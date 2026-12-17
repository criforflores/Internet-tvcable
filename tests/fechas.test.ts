import { describe, expect, it } from "vitest";
import { diaBolivia, fechaMaximaInstalacion, periodoBolivia } from "@/lib/fechas";

describe("fechas en hora de Bolivia (UTC−4)", () => {
  it("a las 02:00 UTC del 1 de enero todavía es diciembre en Bolivia", () => {
    expect(periodoBolivia(new Date("2027-01-01T02:00:00Z"))).toBe("2026-12");
    expect(diaBolivia(new Date("2027-01-01T02:00:00Z"))).toBe("2026-12-31");
  });

  it("a las 04:00 UTC ya es el nuevo mes", () => {
    expect(periodoBolivia(new Date("2027-01-01T04:00:00Z"))).toBe("2027-01");
  });

  it("la instalación vence dos días después, cruzando meses", () => {
    expect(fechaMaximaInstalacion(new Date("2026-12-30T15:00:00Z"))).toBe("2027-01-01");
    expect(fechaMaximaInstalacion(new Date("2027-01-01T01:00:00Z"))).toBe("2027-01-02");
  });
});

import { inicioDiaBolivia, nombrePeriodo } from "@/lib/fechas";

describe("inicioDiaBolivia y nombrePeriodo", () => {
  it("el día de Bolivia empieza a las 04:00 UTC", () => {
    expect(inicioDiaBolivia(new Date("2026-12-17T14:00:00Z")).toISOString()).toBe("2026-12-17T04:00:00.000Z");
    expect(inicioDiaBolivia(new Date("2026-12-18T02:00:00Z")).toISOString()).toBe("2026-12-17T04:00:00.000Z");
  });

  it("nombra el periodo en español", () => {
    expect(nombrePeriodo("2027-01")).toBe("enero 2027");
  });
});

import { cobraMensualidad } from "@/lib/servicios/cobros";

describe("cobraMensualidad", () => {
  it("no cobra el mes de la instalación, sí el siguiente", () => {
    expect(cobraMensualidad(new Date("2026-12-10T15:00:00Z"), "2026-12")).toBe(false);
    expect(cobraMensualidad(new Date("2026-12-10T15:00:00Z"), "2027-01")).toBe(true);
  });

  it("usa la hora de Bolivia: instalado el 30/11 a las 23:00 cuenta como noviembre", () => {
    expect(cobraMensualidad(new Date("2026-12-01T03:00:00Z"), "2026-12")).toBe(true);
  });

  it("sin instalación no cobra", () => {
    expect(cobraMensualidad(null, "2026-12")).toBe(false);
  });
});
