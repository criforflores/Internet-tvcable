import { describe, expect, it } from "vitest";
import { redireccionPara } from "@/lib/acceso";
import { menuPara, puedeAcceder, type Rol } from "@/lib/permisos";
import type { Sesion } from "@/lib/session-token";

const sesion = (rol: Rol): Sesion => ({ userId: 1, rol, nombre: "Prueba" });

describe("puedeAcceder", () => {
  it.each([
    ["ADMIN", "/usuarios", true],
    ["ADMIN", "/cobros", true],
    ["REGISTRO", "/clientes/nuevo", true],
    ["REGISTRO", "/instalaciones", true],
    ["REGISTRO", "/cobros", false],
    ["REGISTRO", "/planes", false],
    ["CAJERO", "/clientes", true],
    ["CAJERO", "/clientes/15", true],
    ["CAJERO", "/clientes/nuevo", false],
    ["CAJERO", "/cobros", true],
    ["CAJERO", "/instalaciones", false],
    ["CAJERO", "/usuarios", false],
  ] as const)("%s en %s → %s", (rol, ruta, esperado) => {
    expect(puedeAcceder(rol, ruta)).toBe(esperado);
  });

  it("no confunde prefijos parecidos", () => {
    expect(puedeAcceder("CAJERO", "/clientes-nuevo")).toBe(true);
    expect(puedeAcceder("REGISTRO", "/planesx")).toBe(true);
  });
});

describe("menuPara", () => {
  it("el cajero solo ve clientes y cobros", () => {
    expect(menuPara("CAJERO").map((m) => m.href)).toEqual(["/clientes", "/cobros"]);
  });

  it("el admin ve todo", () => {
    expect(menuPara("ADMIN")).toHaveLength(5);
  });
});

describe("redireccionPara (proxy)", () => {
  it("manda al login a quien no tiene sesión", () => {
    expect(redireccionPara("/clientes", null)).toBe("/login");
    expect(redireccionPara("/", null)).toBe("/login");
  });

  it("deja ver el login sin sesión", () => {
    expect(redireccionPara("/login", null)).toBeNull();
  });

  it("saca del login a quien ya inició sesión", () => {
    expect(redireccionPara("/login", sesion("CAJERO"))).toBe("/clientes");
  });

  it("bloquea rutas de otro rol", () => {
    expect(redireccionPara("/usuarios", sesion("REGISTRO"))).toBe("/clientes?denegado=1");
  });

  it("deja pasar rutas permitidas", () => {
    expect(redireccionPara("/cobros", sesion("CAJERO"))).toBeNull();
  });
});
