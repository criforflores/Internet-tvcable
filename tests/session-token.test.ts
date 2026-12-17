import { describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { firmarSesion, leerSesion } from "@/lib/session-token";

const SECRETO = "secreto-de-pruebas-con-mas-de-32-caracteres";

describe("token de sesión", () => {
  it("firma y lee la sesión", async () => {
    const token = await firmarSesion({ userId: 7, rol: "CAJERO", nombre: "Carlos" }, SECRETO);
    expect(await leerSesion(token, SECRETO)).toEqual({ userId: 7, rol: "CAJERO", nombre: "Carlos" });
  });

  it("rechaza un token firmado con otro secreto", async () => {
    const token = await firmarSesion({ userId: 7, rol: "ADMIN", nombre: "X" }, `${SECRETO}-otro`);
    expect(await leerSesion(token, SECRETO)).toBeNull();
  });

  it("rechaza un token alterado", async () => {
    const token = await firmarSesion({ userId: 7, rol: "CAJERO", nombre: "X" }, SECRETO);
    const [h, , s] = token.split(".");
    const payload = Buffer.from(JSON.stringify({ sub: "7", rol: "ADMIN", nombre: "X" })).toString("base64url");
    expect(await leerSesion(`${h}.${payload}.${s}`, SECRETO)).toBeNull();
  });

  it("rechaza un token vencido", async () => {
    const vencido = await new SignJWT({ rol: "ADMIN", nombre: "X" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("1")
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(SECRETO));
    expect(await leerSesion(vencido, SECRETO)).toBeNull();
  });

  it("rechaza un rol desconocido", async () => {
    const raro = await new SignJWT({ rol: "SUPERUSER", nombre: "X" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("1")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(SECRETO));
    expect(await leerSesion(raro, SECRETO)).toBeNull();
  });

  it("devuelve null sin cookie", async () => {
    expect(await leerSesion(undefined, SECRETO)).toBeNull();
  });

  it("exige un secreto suficientemente largo para firmar", async () => {
    await expect(firmarSesion({ userId: 1, rol: "ADMIN", nombre: "X" }, "corto")).rejects.toThrow(/SESSION_SECRET/);
  });
});
