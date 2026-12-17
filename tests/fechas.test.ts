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
