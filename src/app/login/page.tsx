import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Ingresar · RedCable" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-stone-100 px-4">
      <div className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">RedCable</h1>
        <p className="mb-6 text-sm text-stone-600">Registro de servicios de internet y TV cable</p>
        <LoginForm />
      </div>
    </main>
  );
}
