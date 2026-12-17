import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { calcularPrecioContrato } from "../src/lib/montos";
import { periodoBolivia } from "../src/lib/fechas";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const PLANES = [
  { tipo: "INTERNET", nombre: "Internet 50 Mb", detalle: "50 Mb", precioMensual: 100 },
  { tipo: "INTERNET", nombre: "Internet 100 Mb", detalle: "100 Mb", precioMensual: 180 },
  { tipo: "TV", nombre: "TV 100 canales", detalle: "100 canales", precioMensual: 70 },
  { tipo: "TV", nombre: "TV 150 canales", detalle: "150 canales", precioMensual: 110 },
] as const;

const USUARIOS = [
  { nombre: "Administrador", email: "admin@redcable.bo", rol: "ADMIN" },
  { nombre: "Rosa Registro", email: "registro@redcable.bo", rol: "REGISTRO" },
  { nombre: "Carlos Cajero", email: "cajero@redcable.bo", rol: "CAJERO" },
] as const;

async function main() {
  const passwordHash = await bcrypt.hash(process.env.SEED_PASSWORD || "cambiar123", 10);

  for (const p of PLANES) {
    await db.plan.upsert({
      where: { tipo_nombre: { tipo: p.tipo, nombre: p.nombre } },
      update: {},
      create: p,
    });
  }

  for (const u of USUARIOS) {
    await db.usuario.upsert({ where: { email: u.email }, update: {}, create: { ...u, passwordHash } });
  }

  if ((await db.tecnico.count()) === 0) {
    await db.tecnico.createMany({
      data: [
        { nombre: "Juan Mamani", telefono: "71234567" },
        { nombre: "Pedro Quispe", telefono: "72345678" },
      ],
    });
  }

  // Clientes de demostración, solo si la base está vacía y no se desactivaron con SEED_DEMO=false.
  if (process.env.SEED_DEMO !== "false" && (await db.cliente.count()) === 0) {
    const planes = await db.plan.findMany();
    const plan = (nombre: string) => planes.find((p) => p.nombre === nombre)!;
    const tecnico = await db.tecnico.findFirstOrThrow();
    const periodo = periodoBolivia();
    // Los clientes demo se instalaron el mes pasado, así que ya deben la mensualidad de este mes.
    const haceUnMes = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000);
    const cajero = await db.usuario.findUniqueOrThrow({ where: { email: "cajero@redcable.bo" } });
    // Una deuda pagada siempre lleva su pago registrado.
    const deuda = (tipo: "INSTALACION" | "MENSUAL", per: string | null, monto: number, pendiente: boolean) =>
      pendiente
        ? { tipo, periodo: per, monto }
        : { tipo, periodo: per, monto, estado: "PAGADA" as const, pago: { create: { monto, usuarioId: cajero.id } } };

    const demo = [
      { nombre: "María Condori", ci: "4567891", telefono: "70011122", ref: "Av. Blanco Galindo km 5, portón verde", internet: "Internet 50 Mb", tv: "TV 100 canales", descuento: 20, debe: true },
      { nombre: "José Flores", ci: "5678912", telefono: "70022233", ref: "Calle Sucre 123, frente a la plaza", internet: "Internet 100 Mb", tv: null, descuento: 0, debe: false },
      { nombre: "Ana Vargas", ci: "6789123", telefono: "70033344", ref: "Barrio Las Flores, casa esquina", internet: null, tv: "TV 150 canales", descuento: 0, debe: true },
    ];

    for (const d of demo) {
      const pi = d.internet ? plan(d.internet) : null;
      const pt = d.tv ? plan(d.tv) : null;
      const precio = calcularPrecioContrato({
        precioInternet: pi?.precioMensual.toNumber(),
        precioTv: pt?.precioMensual.toNumber(),
        descuento: d.descuento,
      });
      await db.cliente.create({
        data: {
          nombre: d.nombre,
          ci: d.ci,
          telefono: d.telefono,
          referenciaUbicacion: d.ref,
          fechaRegistro: haceUnMes,
          contratos: {
            create: {
              fechaAlta: haceUnMes,
              planInternetId: pi?.id,
              planTvId: pt?.id,
              precioAcordado: precio,
              descuento: d.descuento,
              instalacion: {
                create: { tecnicoId: tecnico.id, fechaProgramada: haceUnMes, fechaRealizada: haceUnMes, costo: 150, estado: "REALIZADA" },
              },
              deudas: {
                create: [
                  deuda("INSTALACION", null, 150, d.debe),
                  deuda("MENSUAL", periodo, precio, d.debe),
                ],
              },
            },
          },
        },
      });
    }
  }

  console.log("Semilla aplicada: planes, usuarios, técnicos y clientes de demostración.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
