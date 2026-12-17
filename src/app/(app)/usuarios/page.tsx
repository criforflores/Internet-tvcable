import { exigirRol } from "@/lib/dal";
import { EnConstruccion } from "../en-construccion";

export default async function Page() {
  await exigirRol(["ADMIN"]);
  return <EnConstruccion titulo="Usuarios" sesion={4} />;
}
