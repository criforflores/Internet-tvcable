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

/** Convierte "AAAA-MM-DD" en Date a medianoche UTC, como se guarda una columna DATE. */
export function fechaDesdeDia(dia: string): Date {
  return new Date(`${dia}T00:00:00Z`);
}

/** Muestra una columna DATE (guardada a medianoche UTC) como dd/mm/aaaa. */
export function formatearDia(fecha: Date): string {
  const [a, m, d] = fecha.toISOString().slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

/** Muestra un instante como dd/mm/aaaa en hora de Bolivia. */
export function formatearFechaBolivia(fecha: Date): string {
  return formatearDia(fechaDesdeDia(diaBolivia(fecha)));
}

/** La instalación se agenda entre hoy y hoy + 2 días (hora de Bolivia). */
export function fechaInstalacionValida(dia: string, ahora: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || Number.isNaN(fechaDesdeDia(dia).getTime())) return false;
  if (fechaDesdeDia(dia).toISOString().slice(0, 10) !== dia) return false; // p. ej. 2026-02-30
  return dia >= diaBolivia(ahora) && dia <= fechaMaximaInstalacion(ahora);
}

/** Instante en que empieza el día actual de Bolivia (00:00 en UTC−4). */
export function inicioDiaBolivia(ahora: Date = new Date()): Date {
  return new Date(`${diaBolivia(ahora)}T04:00:00Z`);
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "2026-12" → "diciembre 2026". */
export function nombrePeriodo(periodo: string): string {
  const [a, m] = periodo.split("-");
  return `${MESES[Number(m) - 1] ?? m} ${a}`;
}
