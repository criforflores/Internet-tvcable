/** Bolivia usa UTC−4 todo el año (sin horario de verano). */
const DESFASE_BOLIVIA_MS = -4 * 60 * 60 * 1000;

function enBolivia(fecha: Date): Date {
  return new Date(fecha.getTime() + DESFASE_BOLIVIA_MS);
}

/** Periodo "AAAA-MM" de la fecha según la hora de Bolivia. */
export function periodoBolivia(fecha: Date = new Date()): string {
  const b = enBolivia(fecha);
  return `${b.getUTCFullYear()}-${String(b.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Día "AAAA-MM-DD" de la fecha según la hora de Bolivia. */
export function diaBolivia(fecha: Date = new Date()): string {
  return enBolivia(fecha).toISOString().slice(0, 10);
}

/** Fecha máxima para instalar: hoy (en Bolivia) + 2 días. */
export function fechaMaximaInstalacion(desde: Date = new Date()): string {
  const b = enBolivia(desde);
  b.setUTCDate(b.getUTCDate() + 2);
  return b.toISOString().slice(0, 10);
}
