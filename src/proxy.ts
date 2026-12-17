import { NextResponse, type NextRequest } from "next/server";
import { redireccionPara } from "@/lib/acceso";
import { COOKIE_SESION, leerSesion } from "@/lib/session-token";

export async function proxy(request: NextRequest) {
  const sesion = await leerSesion(request.cookies.get(COOKIE_SESION)?.value);
  const destino = redireccionPara(request.nextUrl.pathname, sesion);
  if (!destino) return NextResponse.next();
  return NextResponse.redirect(new URL(destino, request.nextUrl));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico)$).*)"],
};
