import { redirect } from "next/navigation";
import { RUTA_INICIO } from "@/lib/permisos";

export default function Home() {
  redirect(RUTA_INICIO);
}
