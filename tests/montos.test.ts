import { describe, expect, it } from "vitest";
import { calcularPrecioContrato, formatearBs, totalPendiente } from "@/lib/montos";

describe("calcularPrecioContrato", () => {
  it("cobra solo internet", () => {
    expect(calcularPrecioContrato({ precioInternet: 100 })).toBe(100);
  });

  it("cobra solo TV", () => {
    expect(calcularPrecioContrato({ precioTv: 70 })).toBe(70);
  });

  it("suma el combo y resta el descuento", () => {
    expect(calcularPrecioContrato({ precioInternet: 180, precioTv: 110, descuento: 40 })).toBe(250);
  });

  it("no pierde centavos con decimales", () => {
    expect(calcularPrecioContrato({ precioInternet: 99.9, precioTv: 70.2, descuento: 0.1 })).toBe(170);
  });

  it("rechaza un contrato sin servicios", () => {
    expect(() => calcularPrecioContrato({})).toThrow(/internet, TV o ambos/);
  });

  it("rechaza descuentos negativos o mayores al total", () => {
    expect(() => calcularPrecioContrato({ precioInternet: 100, descuento: -1 })).toThrow();
    expect(() => calcularPrecioContrato({ precioInternet: 100, descuento: 100.01 })).toThrow();
  });
});

describe("totalPendiente", () => {
  it("suma solo las deudas pendientes", () => {
    expect(
      totalPendiente([
        { monto: 150, estado: "PENDIENTE" },
        { monto: 0.1, estado: "PENDIENTE" },
        { monto: 0.2, estado: "PENDIENTE" },
        { monto: 180, estado: "PAGADA" },
      ]),
    ).toBe(150.3);
  });

  it("es cero sin deudas", () => {
    expect(totalPendiente([])).toBe(0);
  });
});

describe("formatearBs", () => {
  it("muestra dos decimales", () => {
    expect(formatearBs(150)).toMatch(/^Bs 150[.,]00$/);
  });
});
