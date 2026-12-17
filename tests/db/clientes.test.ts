import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { asignarTecnico, completarInstalacion, registrarCliente } from "@/lib/servicios/clientes";
import { ErrorNegocio } from "@/lib/servicios/errores";
import type { NuevoCliente } from "@/lib/validaciones";
import { crearDbTest, hayBaseDeTest, limpiar, sembrarBasico } from "./helpers";

describe.skipIf(!hayBaseDeTest)("clientes e instalaciones (PostgreSQL)", () => {
  const db = crearDbTest();
  let s: Awaited<ReturnType<typeof sembrarBasico>>;

  const datos = (extra: Partial<NuevoCliente> = {}): NuevoCliente => ({
    nombre: "María Condori",
    ci: "4567891",
    telefono: "70011122",
    referenciaUbicacion: "Av. Blanco Galindo km 5",
    planInternetId: s.internet.id,
    planTvId: s.tv.id,
    descuento: 20,
    fechaProgramada: "2026-12-18",
    tecnicoId: undefined,
    ...extra,
  });

  beforeEach(async () => {
    await limpiar(db);
    s = await sembrarBasico(db);
  });
  afterAll(() => db.$disconnect());

  it("registra cliente, contrato con precio congelado e instalación pendiente", async () => {
    const id = await registrarCliente(db, datos());
    const contrato = await db.contrato.findFirstOrThrow({ where: { clienteId: id }, include: { instalacion: true } });
    expect(contrato.precioAcordado.toNumber()).toBe(150);
    expect(contrato.descuento.toNumber()).toBe(20);
    expect(contrato.instalacion?.estado).toBe("PENDIENTE");
    expect(contrato.instalacion?.fechaProgramada.toISOString().slice(0, 10)).toBe("2026-12-18");
    expect(await db.deuda.count()).toBe(0);
  });

  it("rechaza un CI repetido sin dejar datos a medias", async () => {
    await registrarCliente(db, datos());
    await expect(registrarCliente(db, datos({ nombre: "Otra" }))).rejects.toThrow(/Ya existe un cliente con ese CI/);
    expect(await db.cliente.count()).toBe(1);
    expect(await db.contrato.count()).toBe(1);
  });

  it("rechaza planes inactivos o del tipo equivocado", async () => {
    await expect(registrarCliente(db, datos({ planTvId: s.inactivo.id }))).rejects.toBeInstanceOf(ErrorNegocio);
    await expect(registrarCliente(db, datos({ planInternetId: s.tv.id, planTvId: undefined }))).rejects.toThrow(
      /internet/,
    );
  });

  it("rechaza un descuento mayor al precio", async () => {
    await expect(registrarCliente(db, datos({ descuento: 500 }))).rejects.toThrow(/descuento/);
  });

  it("al completar la instalación genera una sola deuda por el costo", async () => {
    const id = await registrarCliente(db, datos({ tecnicoId: s.tecnico.id }));
    const inst = await db.instalacion.findFirstOrThrow({ where: { contrato: { clienteId: id } } });

    await completarInstalacion(db, inst.id, 150);
    await expect(completarInstalacion(db, inst.id, 150)).rejects.toThrow(/ya fue marcada/);

    const deudas = await db.deuda.findMany();
    expect(deudas).toHaveLength(1);
    expect(deudas[0]).toMatchObject({ tipo: "INSTALACION", estado: "PENDIENTE", periodo: null });
    expect(deudas[0].monto.toNumber()).toBe(150);
    const final = await db.instalacion.findUniqueOrThrow({ where: { id: inst.id } });
    expect(final.estado).toBe("REALIZADA");
    expect(final.costo?.toNumber()).toBe(150);
  });

  it("una instalación sin costo no genera deuda", async () => {
    const id = await registrarCliente(db, datos({ tecnicoId: s.tecnico.id }));
    const inst = await db.instalacion.findFirstOrThrow({ where: { contrato: { clienteId: id } } });
    await completarInstalacion(db, inst.id, 0);
    expect(await db.deuda.count()).toBe(0);
  });

  it("exige técnico antes de completar, y no reasigna una instalación realizada", async () => {
    const id = await registrarCliente(db, datos());
    const inst = await db.instalacion.findFirstOrThrow({ where: { contrato: { clienteId: id } } });
    await expect(completarInstalacion(db, inst.id, 100)).rejects.toThrow(/Asigna un técnico/);

    await asignarTecnico(db, inst.id, s.tecnico.id);
    await completarInstalacion(db, inst.id, 100);
    await expect(asignarTecnico(db, inst.id, s.tecnico.id)).rejects.toThrow(/ya fue realizada/);
  });
});
