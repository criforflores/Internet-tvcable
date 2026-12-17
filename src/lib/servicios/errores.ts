import { Prisma } from "@/generated/prisma/client";

/** Error de negocio con un mensaje apto para mostrar al usuario. */
export class ErrorNegocio extends Error {
  constructor(
    message: string,
    readonly campo?: string,
  ) {
    super(message);
    this.name = "ErrorNegocio";
  }
}

export function esViolacionUnica(e: unknown, campo?: string): boolean {
  if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") return false;
  if (!campo) return true;
  return JSON.stringify(e.meta ?? {}).includes(campo);
}
