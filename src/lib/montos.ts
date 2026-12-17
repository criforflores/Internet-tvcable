/** Cálculos de dinero en bolivianos. Internamente se trabaja en centavos para evitar errores de redondeo. */

export const aCentavos = (bs: number) => Math.round(bs * 100);
export const aBs = (centavos: number) => centavos / 100;

export type ServiciosContrato = {
  precioInternet?: number | null;
  precioTv?: number | null;
  descuento?: number;
};

/** Precio mensual acordado: suma de los planes elegidos menos el descuento manual. */
export function calcularPrecioContrato({ precioInternet, precioTv, descuento = 0 }: ServiciosContrato): number {
  if (precioInternet == null && precioTv == null) {
    throw new Error("El contrato debe incluir internet, TV o ambos");
  }
  const suma = aCentavos(precioInternet ?? 0) + aCentavos(precioTv ?? 0);
  const desc = aCentavos(descuento);
  if (desc < 0) throw new Error("El descuento no puede ser negativo");
  if (desc > suma) throw new Error("El descuento no puede superar el precio de los planes");
  return aBs(suma - desc);
}

/** Suma de las deudas pendientes. */
export function totalPendiente(deudas: readonly { monto: number; estado: string }[]): number {
  return aBs(
    deudas.filter((d) => d.estado === "PENDIENTE").reduce((acc, d) => acc + aCentavos(d.monto), 0),
  );
}

const formato = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatearBs(monto: number): string {
  return `Bs ${formato.format(monto)}`;
}
