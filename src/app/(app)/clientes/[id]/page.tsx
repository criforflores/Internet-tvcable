import { exigirRol } from "@/lib/dal";
import { EnConstruccion } from "../../en-construccion";

export default async function Page() {
  await exigirRol(["ADMIN", "REGISTRO", "CAJERO"]);
  return <EnConstruccion titulo="Detalle del cliente" sesion={2} />;
}
