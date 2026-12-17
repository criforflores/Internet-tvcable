import { exigirRol } from "@/lib/dal";
import { EnConstruccion } from "../en-construccion";

export default async function Page() {
  await exigirRol(["ADMIN", "CAJERO"]);
  return <EnConstruccion titulo="Cobros" sesion={3} />;
}
