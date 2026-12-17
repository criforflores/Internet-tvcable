import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App interna detrás de login: todas las pantallas dependen de la sesión y se
  // renderizan por petición, así que no usamos Cache Components ni prefetch parcial.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
