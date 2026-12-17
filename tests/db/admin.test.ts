import bcrypt from "bcryptjs";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { actualizarPlan, actualizarUsuario, crearUsuario } from "@/lib/servicios/admin";
import { registrarCliente } from "@/lib/servicios/clientes";
import { crearDbTest, hayBaseDeTest, limpiar, sembrarBasico } from "./helpers";

describe.skipIf(!hayBaseDeTest)("planes y usuarios (PostgreSQL)", () => {
  const db = crearDbTest();
  let s: Awaited<ReturnType<typeof sembrarBasico>>;

  beforeEach(async () => {
    await limpiar(db);
    s = await sembrarBasico(db);
  });
  afterAll(() => db.$disconnect());

  const admin = (email = "a@x.bo") => crearUsuario(db, { nombre: "Admin", email, password: "secreta123", rol: "ADMIN" });

  it("subir el precio de un plan no cambia contratos existentes, sí los nuevos", async () => {
    const base = {
      telefono: "70000000",
      referenciaUbicacion: "Calle 1",
      planTvId: undefined,
      descuento: 0,
      fechaProgramada: "2026-12-17",
      tecnicoId: undefined,
      planInternetId: s.internet.id,
    };
    const viejo = await registrarCliente(db, { ...base, nombre: "Viejo", ci: "1001" });
    await actualizarPlan(db, s.internet.id, { precioMensual: 120, activo: true });
    const nuevo = await registrarCliente(db, { ...base, nombre: "Nuevo", ci: "1002" });

    const precio = async (clienteId: number) =>
      (await db.contrato.findFirstOrThrow({ where: { clienteId } })).precioAcordado.toNumber();
    expect(await precio(viejo)).toBe(100);
    expect(await precio(nuevo)).toBe(120);
  });

  it("crea usuarios con la contraseña hasheada y rechaza correos repetidos", async () => {
    const { id } = await crearUsuario(db, { nombre: "Caja", email: "caja@x.bo", password: "secreta123", rol: "CAJERO" });
    const u = await db.usuario.findUniqueOrThrow({ where: { id } });
    expect(u.passwordHash).not.toBe("secreta123");
    expect(await bcrypt.compare("secreta123", u.passwordHash)).toBe(true);
    await expect(
      crearUsuario(db, { nombre: "Otro", email: "caja@x.bo", password: "secreta123", rol: "REGISTRO" }),
    ).rejects.toThrow(/Ya existe un usuario/);
  });

  it("nadie puede desactivarse ni quitarse el rol de admin a sí mismo", async () => {
    const yo = await admin();
    await admin("b@x.bo");
    await expect(actualizarUsuario(db, yo.id, { activo: false }, yo.id)).rejects.toThrow(/propio rol/);
    await expect(actualizarUsuario(db, yo.id, { rol: "CAJERO" }, yo.id)).rejects.toThrow(/propio rol/);
  });

  it("siempre queda al menos un administrador activo", async () => {
    const a = await admin();
    const b = await admin("b@x.bo");
    await actualizarUsuario(db, b.id, { activo: false }, a.id);
    const c = await crearUsuario(db, { nombre: "C", email: "c@x.bo", password: "secreta123", rol: "REGISTRO" });
    // b (inactivo) intenta dejar sin admins a a: no lo permite aunque el actor sea otro
    await expect(actualizarUsuario(db, a.id, { rol: "CAJERO" }, c.id)).rejects.toThrow(/al menos un administrador/);
  });

  it("desactiva y reactiva a un empleado y cambia su rol", async () => {
    const a = await admin();
    const { id } = await crearUsuario(db, { nombre: "R", email: "r@x.bo", password: "secreta123", rol: "REGISTRO" });
    await actualizarUsuario(db, id, { activo: false }, a.id);
    expect((await db.usuario.findUniqueOrThrow({ where: { id } })).activo).toBe(false);
    await actualizarUsuario(db, id, { activo: true, rol: "CAJERO" }, a.id);
    expect(await db.usuario.findUniqueOrThrow({ where: { id } })).toMatchObject({ activo: true, rol: "CAJERO" });
  });
});
