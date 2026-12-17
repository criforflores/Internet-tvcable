import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Los tests de base comparten una sola base de test, así que los archivos corren en serie.
  test: { environment: "node", include: ["tests/**/*.test.ts"], fileParallelism: false },
});
