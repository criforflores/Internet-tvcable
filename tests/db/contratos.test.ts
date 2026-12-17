import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { generarDeudasDelMes } from "@/lib/servicios/cobros";
import { actualizarContrato, completarInstalacion, registrarCliente } from "@/lib/servicios/clientes";
import { crearDbTest, hayBaseDeTest, limpiar, sembrarBasico } from "./helpers";

describe.skipIf(!hayBaseDeTest)("cambiar plan o precio especial de un contrato (PostgreSQL)", () => {
  const db = crearDbTest();
  let s: Awaited<ReturnType<typeof sembrarBasico>>;
  let contratoId: number;

  beforeEach(async () => {
    await limpiar(db);
    s = await sembrarBasico(db);
    const id = await registrarCliente(db, {
      nombre: "Cliente especial",
      ci: "1001",
      telefono: "70000000",
      referenciaUbicacion: "Calle 1",
      planInternetId: s.internet.id,
      planTvId: s.tv.id,
      descuento: 0,
      fechaProgramada: "2026-11-20",
      tecnicoId: s.tecnico.id,
    });
    const c = await db.contrato.findFirstOrThrow({ where: { clienteId: id }, include: { instalacion: true } });
    contratoId = c.id;
    await completarInstalacion(db, c.instalacion!.id, 0, new Date("2026-11-20T15:00:00Z"));
  });
  afterAll(() => db.$disconnect());

  it("un precio especial reemplaza el cálculo y aplica desde la próxima mensualidad", async () => {
    await generarDeudasDelMes(db, new Date("2026-12-10T15:00:00Z"));
    const c = await actualizarContrato(db, contratoId, { planInternetId: s.internet.id, planTvId: s.tv.id, descuento: 0, precioEspecial: 125.5 });
    expect(c).toMatchObject({ precioEspecial: true });
    expect(c.precioAcordado.toNumber()).toBe(125.5);

    await generarDeudasDelMes(db, new Date("2027-01-10T15:00:00Z"));
    const deudas = await db.deuda.findMany({ where: { tipo: "MENSUAL" }, orderBy: { periodo: "asc" } });
    expect(deudas.map((d) => [d.periodo, d.monto.toNumber()])).toEqual([
      ["2026-12", 170],
      ["2027-01", 125.5],
    ]);
  });

  it("cambiar de plan recalcula con planes y descuento, y quita el precio especial", async () => {
    await actualizarContrato(db, contratoId, { planInternetId: s.internet.id, descuento: 0, precioEspecial: 50 });
    const c = await actualizarContrato(db, contratoId, { planInternetId: s.internet.id, planTvId: undefined, descuento: 10 });
    expect(c).toMatchObject({ precioEspecial: false, planTvId: null });
    expect(c.precioAcordado.toNumber()).toBe(90);
  });

  it("conserva un plan dado de baja que el contrato ya tenía, pero no deja asignar otro dado de baja", async () => {
    await db.plan.update({ where: { id: s.tv.id }, data: { activo: false } });
    await expect(
      actualizarContrato(db, contratoId, { planInternetId: s.internet.id, planTvId: s.tv.id, descuento: 0 }),
    ).resolves.toBeTruthy();
    await expect(
      actualizarContrato(db, contratoId, { planInternetId: s.internet.id, planTvId: s.inactivo.id, descuento: 0 }),
    ).rejects.toThrow(/no está disponible/);
  });

  it("exige al menos un servicio", async () => {
    await expect(actualizarContrato(db, contratoId, { descuento: 0 })).rejects.toThrow(/al menos un plan/);
  });
});
