import { exigirRol } from "@/lib/dal";
import { EnConstruccion } from "../../en-construccion";

export default async function Page() {
  await exigirRol(["ADMIN", "REGISTRO"]);
  return <EnConstruccion titulo="Nuevo cliente" sesion={2} />;
}
