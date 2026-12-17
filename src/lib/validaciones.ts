import { z } from "zod";
import { fechaInstalacionValida, fechaMaximaInstalacion } from "./fechas";

/** Campo de formulario opcional que llega como "" cuando no se elige nada. */
const idOpcional = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.coerce.number().int().positive().optional(),
);

const monto = (campo: string) =>
  z.preprocess(
    (v) => (v === "" || v == null ? 0 : v),
    z.coerce
      .number({ error: `${campo} debe ser un número` })
      .min(0, { error: `${campo} no puede ser negativo` })
      .max(100000, { error: `${campo} es demasiado alto` })
      .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, {
        error: `${campo} admite hasta 2 decimales`,
      }),
  );

export const NuevoClienteSchema = z
  .object({
    nombre: z.string().trim().min(3, { error: "Escribe el nombre completo" }).max(120),
    ci: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^\d{4,10}(-[0-9A-Z]{1,3})?$/, { error: "CI inválido (ej.: 4567891 o 4567891-1B)" }),
    telefono: z
      .string()
      .trim()
      .regex(/^\d{7,8}$/, { error: "Teléfono de 7 u 8 dígitos" }),
    referenciaUbicacion: z.string().trim().min(5, { error: "Describe cómo llegar al domicilio" }).max(300),
    planInternetId: idOpcional,
    planTvId: idOpcional,
    descuento: monto("El descuento"),
    fechaProgramada: z.string().trim(),
    tecnicoId: idOpcional,
  })
  .refine((d) => d.planInternetId != null || d.planTvId != null, {
    error: "Elige al menos un plan de internet o de TV",
    path: ["planInternetId"],
  })
  .refine((d) => fechaInstalacionValida(d.fechaProgramada), {
    error: `La instalación debe agendarse entre hoy y el ${fechaMaximaInstalacion()}`,
    path: ["fechaProgramada"],
  });

export type NuevoCliente = z.infer<typeof NuevoClienteSchema>;

export const CompletarInstalacionSchema = z.object({
  instalacionId: z.coerce.number().int().positive(),
  costo: monto("El costo"),
});

export const AsignarTecnicoSchema = z.object({
  instalacionId: z.coerce.number().int().positive(),
  tecnicoId: z.coerce.number({ error: "Elige un técnico" }).int().positive({ error: "Elige un técnico" }),
});

export type ErroresCampo = Partial<Record<string, string[]>>;

/** Convierte los errores de zod en un mapa campo → mensajes. */
export function erroresPorCampo(error: z.ZodError): ErroresCampo {
  const out: ErroresCampo = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? "_");
    (out[campo] ??= []).push(issue.message);
  }
  return out;
}
