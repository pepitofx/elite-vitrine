import type { NextConfig } from "next";

// cacheComponents/partialPrefetching ficam desligados: a vitrine lê o banco a
// cada visita (sempre atualizada após mudanças no painel) e esse modelo é o
// mais bem suportado na hospedagem da Netlify.
const nextConfig: NextConfig = {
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
