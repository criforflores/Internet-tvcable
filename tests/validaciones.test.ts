import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fechaInstalacionValida, formatearDia } from "@/lib/fechas";
import { CompletarInstalacionSchema, erroresPorCampo, NuevoClienteSchema } from "@/lib/validaciones";

describe("fechaInstalacionValida", () => {
  // 17/12/2026 10:00 en Bolivia
  const ahora = new Date("2026-12-17T14:00:00Z");

  it("acepta hoy, mañana y pasado mañana", () => {
    expect(fechaInstalacionValida("2026-12-17", ahora)).toBe(true);
    expect(fechaInstalacionValida("2026-12-19", ahora)).toBe(true);
  });

  it("rechaza ayer y más de 2 días", () => {
    expect(fechaInstalacionValida("2026-12-16", ahora)).toBe(false);
    expect(fechaInstalacionValida("2026-12-20", ahora)).toBe(false);
  });

  it("rechaza fechas mal escritas o inexistentes", () => {
    expect(fechaInstalacionValida("17/12/2026", ahora)).toBe(false);
    expect(fechaInstalacionValida("2026-02-30", ahora)).toBe(false);
  });

  it("usa el día de Bolivia aunque en UTC ya sea mañana", () => {
    const noche = new Date("2026-12-18T02:00:00Z"); // 17/12 22:00 en Bolivia
    expect(fechaInstalacionValida("2026-12-17", noche)).toBe(true);
  });
});

describe("formatearDia", () => {
  it("muestra dd/mm/aaaa", () => {
    expect(formatearDia(new Date("2026-12-05T00:00:00Z"))).toBe("05/12/2026");
  });
});

describe("NuevoClienteSchema", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T14:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  const base = {
    nombre: "  María Condori ",
    ci: "4567891-1b",
    telefono: "70011122",
    referenciaUbicacion: "Av. Blanco Galindo km 5",
    planInternetId: "1",
    planTvId: "",
    descuento: "",
    fechaProgramada: "2026-12-18",
    tecnicoId: "",
  };

  it("normaliza los datos de un formulario válido", () => {
    const r = NuevoClienteSchema.parse(base);
    expect(r).toMatchObject({ nombre: "María Condori", ci: "4567891-1B", planInternetId: 1, descuento: 0 });
    expect(r.planTvId).toBeUndefined();
    expect(r.tecnicoId).toBeUndefined();
  });

  it("exige al menos un servicio", () => {
    const r = NuevoClienteSchema.safeParse({ ...base, planInternetId: "" });
    expect(r.success).toBe(false);
    if (!r.success) expect(erroresPorCampo(r.error).planInternetId?.[0]).toMatch(/al menos un plan/);
  });

  it("rechaza CI, teléfono y fecha inválidos", () => {
    const r = NuevoClienteSchema.safeParse({ ...base, ci: "abc", telefono: "123", fechaProgramada: "2026-12-25" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(erroresPorCampo(r.error)).sort()).toEqual(["ci", "fechaProgramada", "telefono"]);
  });

  it("rechaza descuentos negativos o con más de 2 decimales", () => {
    expect(NuevoClienteSchema.safeParse({ ...base, descuento: "-5" }).success).toBe(false);
    expect(NuevoClienteSchema.safeParse({ ...base, descuento: "1.005" }).success).toBe(false);
    expect(NuevoClienteSchema.safeParse({ ...base, descuento: "10.50" }).success).toBe(true);
  });
});

describe("CompletarInstalacionSchema", () => {
  it("acepta costo 0 y rechaza texto", () => {
    expect(CompletarInstalacionSchema.parse({ instalacionId: "3", costo: "0" })).toEqual({ instalacionId: 3, costo: 0 });
    expect(CompletarInstalacionSchema.safeParse({ instalacionId: "3", costo: "abc" }).success).toBe(false);
  });
});

import { CambioUsuarioSchema, NuevoUsuarioSchema, PlanSchema } from "@/lib/validaciones";

describe("formularios de administración", () => {
  it("PlanSchema lee la casilla y exige precio positivo", () => {
    expect(PlanSchema.parse({ id: "1", precioMensual: "120.5", activo: "on" })).toEqual({ id: 1, precioMensual: 120.5, activo: true });
    expect(PlanSchema.parse({ id: "1", precioMensual: "120", activo: "false" }).activo).toBe(false);
    expect(PlanSchema.safeParse({ id: "1", precioMensual: "0", activo: "on" }).success).toBe(false);
  });

  it("NuevoUsuarioSchema normaliza el correo y exige 8 caracteres y un rol válido", () => {
    expect(NuevoUsuarioSchema.parse({ nombre: "Ana", email: " Ana@RedCable.bo ", password: "12345678", rol: "CAJERO" }).email).toBe("ana@redcable.bo");
    expect(NuevoUsuarioSchema.safeParse({ nombre: "Ana", email: "a@b.bo", password: "corta", rol: "CAJERO" }).success).toBe(false);
    expect(NuevoUsuarioSchema.safeParse({ nombre: "Ana", email: "a@b.bo", password: "12345678", rol: "JEFE" }).success).toBe(false);
  });

  it("CambioUsuarioSchema convierte activo a booleano", () => {
    expect(CambioUsuarioSchema.parse({ id: "4", activo: "false" })).toEqual({ id: 4, activo: false });
  });
});
