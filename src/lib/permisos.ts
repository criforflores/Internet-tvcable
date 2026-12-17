/**
 * Roles fijos y reglas de acceso por ruta.
 * Archivo puro (sin Prisma ni cookies) para usarlo en el proxy, en el servidor y en tests.
 */
export const ROLES = ["ADMIN", "REGISTRO", "CAJERO"] as const;
export type Rol = (typeof ROLES)[number];

export const ETIQUETA_ROL: Record<Rol, string> = {
  ADMIN: "Administrador",
  REGISTRO: "Registro",
  CAJERO: "Cajero",
};

type Regla = { prefijo: string; roles: readonly Rol[] };

/** Las reglas más específicas van primero: gana la primera que coincide. */
const REGLAS: readonly Regla[] = [
  { prefijo: "/clientes/nuevo", roles: ["ADMIN", "REGISTRO"] },
  { prefijo: "/clientes", roles: ["ADMIN", "REGISTRO", "CAJERO"] },
  { prefijo: "/instalaciones", roles: ["ADMIN", "REGISTRO"] },
  { prefijo: "/cobros", roles: ["ADMIN", "CAJERO"] },
  { prefijo: "/planes", roles: ["ADMIN"] },
  { prefijo: "/usuarios", roles: ["ADMIN"] },
];

export const RUTAS_PUBLICAS = ["/login"] as const;

export const RUTA_INICIO = "/clientes";

function coincide(ruta: string, prefijo: string): boolean {
  return ruta === prefijo || ruta.startsWith(`${prefijo}/`);
}

export function esRutaPublica(ruta: string): boolean {
  return RUTAS_PUBLICAS.some((p) => coincide(ruta, p));
}

/** Roles que pueden entrar a la ruta, o null si la ruta no tiene regla de rol. */
export function rolesPermitidos(ruta: string): readonly Rol[] | null {
  return REGLAS.find((r) => coincide(ruta, r.prefijo))?.roles ?? null;
}

export function puedeAcceder(rol: Rol, ruta: string): boolean {
  const roles = rolesPermitidos(ruta);
  return roles === null || roles.includes(rol);
}

export function esRol(valor: unknown): valor is Rol {
  return typeof valor === "string" && (ROLES as readonly string[]).includes(valor);
}

export const MENU: readonly { href: string; etiqueta: string }[] = [
  { href: "/clientes", etiqueta: "Clientes" },
  { href: "/instalaciones", etiqueta: "Instalaciones" },
  { href: "/cobros", etiqueta: "Cobros" },
  { href: "/planes", etiqueta: "Planes" },
  { href: "/usuarios", etiqueta: "Usuarios" },
];

export function menuPara(rol: Rol) {
  return MENU.filter((m) => puedeAcceder(rol, m.href));
}
