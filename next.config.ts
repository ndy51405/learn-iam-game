import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 沒有伺服器端資料，輸出成純靜態檔（out/）。
  output: "export",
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
