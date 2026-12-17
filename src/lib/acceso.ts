import { esRutaPublica, puedeAcceder, RUTA_INICIO } from "./permisos";
import type { Sesion } from "./session-token";

/**
 * Decide a dónde redirigir una petición según la sesión (chequeo optimista del proxy).
 * Devuelve la ruta destino o null si se deja pasar.
 */
export function redireccionPara(ruta: string, sesion: Sesion | null): string | null {
  if (esRutaPublica(ruta)) {
    return sesion ? RUTA_INICIO : null;
  }
  if (!sesion) return "/login";
  if (ruta === "/") return RUTA_INICIO;
  if (!puedeAcceder(sesion.rol, ruta)) return `${RUTA_INICIO}?denegado=1`;
  return null;
}
