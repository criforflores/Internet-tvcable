import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { generarDeudasDelMes, listarDeudasPendientes, registrarPago } from "@/lib/servicios/cobros";
import { completarInstalacion, registrarCliente } from "@/lib/servicios/clientes";
import { crearDbTest, hayBaseDeTest, limpiar, sembrarBasico } from "./helpers";

describe.skipIf(!hayBaseDeTest)("deudas del mes y pagos (PostgreSQL)", () => {
  const db = crearDbTest();
  let s: Awaited<ReturnType<typeof sembrarBasico>>;
  let cajeroId: number;

  const NOV = new Date("2026-11-20T14:00:00Z"); // fecha de instalación por defecto
  const DIC = new Date("2026-12-17T14:00:00Z");
  const ENE = new Date("2027-01-05T14:00:00Z");

  async function cliente(
    ci: string,
    opts: { instalado?: boolean; descuento?: number; activo?: boolean; instaladoEl?: Date } = {},
  ) {
    const { instalado = true, descuento = 0, activo = true, instaladoEl = NOV } = opts;
    const id = await registrarCliente(db, {
      nombre: `Cliente ${ci}`,
      ci,
      telefono: "70000000",
      referenciaUbicacion: "Calle 1",
      planInternetId: s.internet.id,
      planTvId: s.tv.id,
      descuento,
      fechaProgramada: "2026-12-17",
      tecnicoId: s.tecnico.id,
    });
    const contrato = await db.contrato.findFirstOrThrow({ where: { clienteId: id }, include: { instalacion: true } });
    if (instalado) await completarInstalacion(db, contrato.instalacion!.id, 0, instaladoEl);
    if (!activo) await db.contrato.update({ where: { id: contrato.id }, data: { estado: "INACTIVO" } });
    return contrato;
  }

  beforeEach(async () => {
    await limpiar(db);
    s = await sembrarBasico(db);
    cajeroId = (await db.usuario.create({ data: { nombre: "Caja", email: "c@x.bo", passwordHash: "x", rol: "CAJERO" } })).id;
  });
  afterAll(() => db.$disconnect());

  it("genera una deuda por contrato activo e instalado, con su precio acordado", async () => {
    const a = await cliente("1001", { descuento: 20 });
    await cliente("1002", { instalado: false });
    await cliente("1003", { activo: false });

    const r = await generarDeudasDelMes(db, DIC);
    expect(r).toEqual({ periodo: "2026-12", creadas: 1, yaExistian: 0 });

    const deudas = await db.deuda.findMany({ where: { tipo: "MENSUAL" } });
    expect(deudas).toHaveLength(1);
    expect(deudas[0].contratoId).toBe(a.id);
    expect(deudas[0].monto.toNumber()).toBe(150);
  });

  it("en el mes de la instalación solo se cobra la instalación; la mensualidad empieza el mes siguiente", async () => {
    const c = await cliente("1001", { instaladoEl: new Date("2026-12-01T05:00:00Z") });
    expect(await generarDeudasDelMes(db, DIC)).toMatchObject({ creadas: 0 });
    expect(await generarDeudasDelMes(db, ENE)).toMatchObject({ periodo: "2027-01", creadas: 1 });
    const d = await db.deuda.findFirstOrThrow({ where: { tipo: "MENSUAL" } });
    expect(d).toMatchObject({ contratoId: c.id, periodo: "2027-01" });
  });

  it("pulsar dos veces en el mismo mes no duplica; el mes siguiente sí genera", async () => {
    await cliente("1001");
    await cliente("1002");
    await generarDeudasDelMes(db, DIC);
    expect(await generarDeudasDelMes(db, DIC)).toEqual({ periodo: "2026-12", creadas: 0, yaExistian: 2 });
    expect(await generarDeudasDelMes(db, ENE)).toMatchObject({ periodo: "2027-01", creadas: 2 });
    expect(await db.deuda.count({ where: { tipo: "MENSUAL" } })).toBe(4);
  });

  it("dos generaciones simultáneas tampoco duplican", async () => {
    await cliente("1001");
    await cliente("1002");
    const [x, y] = await Promise.all([generarDeudasDelMes(db, DIC), generarDeudasDelMes(db, DIC)]);
    expect(x.creadas + y.creadas).toBe(2);
    expect(await db.deuda.count({ where: { tipo: "MENSUAL" } })).toBe(2);
  });

  it("un cambio de precio del plan no altera el monto del contrato existente", async () => {
    await cliente("1001");
    await db.plan.update({ where: { id: s.internet.id }, data: { precioMensual: 999 } });
    await generarDeudasDelMes(db, DIC);
    const d = await db.deuda.findFirstOrThrow({ where: { tipo: "MENSUAL" } });
    expect(d.monto.toNumber()).toBe(170);
  });

  it("registra el pago completo y marca la deuda como pagada", async () => {
    await cliente("1001");
    await generarDeudasDelMes(db, DIC);
    const deuda = await db.deuda.findFirstOrThrow();
    const pago = await registrarPago(db, deuda.id, cajeroId, DIC);

    expect(pago.monto.toNumber()).toBe(170);
    expect(pago.usuarioId).toBe(cajeroId);
    expect((await db.deuda.findUniqueOrThrow({ where: { id: deuda.id } })).estado).toBe("PAGADA");
    expect(await listarDeudasPendientes(db)).toHaveLength(0);
  });

  it("no permite cobrar dos veces la misma deuda, ni a la vez", async () => {
    await cliente("1001");
    await generarDeudasDelMes(db, DIC);
    const deuda = await db.deuda.findFirstOrThrow();

    const resultados = await Promise.allSettled([
      registrarPago(db, deuda.id, cajeroId),
      registrarPago(db, deuda.id, cajeroId),
    ]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await expect(registrarPago(db, deuda.id, cajeroId)).rejects.toThrow(/ya fue cobrada/);
    expect(await db.pago.count()).toBe(1);
  });

  it("busca deudas pendientes por nombre o CI", async () => {
    await cliente("1001");
    await cliente("2002");
    await generarDeudasDelMes(db, DIC);
    expect(await listarDeudasPendientes(db, "2002")).toHaveLength(1);
    expect(await listarDeudasPendientes(db, "cliente")).toHaveLength(2);
  });
});
