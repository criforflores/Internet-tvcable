export function EnConstruccion({ titulo, sesion }: { titulo: string; sesion: number }) {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold">{titulo}</h1>
      <p className="text-stone-600">Esta pantalla se construye en la sesión {sesion}.</p>
    </div>
  );
}
