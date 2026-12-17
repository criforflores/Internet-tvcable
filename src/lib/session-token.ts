import { SignJWT, jwtVerify } from "jose";
import { esRol, type Rol } from "./permisos";

export const COOKIE_SESION = "redcable_sesion";
export const DURACION_SESION_MS = 8 * 60 * 60 * 1000; // una jornada de trabajo

export type Sesion = { userId: number; rol: Rol; nombre: string };

function clave(secreto: string | undefined): Uint8Array {
  if (!secreto || secreto.length < 32) {
    throw new Error("SESSION_SECRET debe tener al menos 32 caracteres");
  }
  return new TextEncoder().encode(secreto);
}

export async function firmarSesion(
  sesion: Sesion,
  secreto = process.env.SESSION_SECRET,
): Promise<string> {
  return new SignJWT({ rol: sesion.rol, nombre: sesion.nombre })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(sesion.userId))
    .setIssuedAt()
    .setExpirationTime(new Date(Date.now() + DURACION_SESION_MS))
    .sign(clave(secreto));
}

/** Devuelve la sesión si el token es válido y no venció; si no, null. */
export async function leerSesion(
  token: string | undefined,
  secreto = process.env.SESSION_SECRET,
): Promise<Sesion | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, clave(secreto), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || !esRol(payload.rol) || typeof payload.nombre !== "string") {
      return null;
    }
    return { userId, rol: payload.rol, nombre: payload.nombre };
  } catch {
    return null;
  }
}
