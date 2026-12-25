import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 沒有伺服器端資料，輸出成純靜態檔（out/）。
  output: "export",
  // 每頁輸出成資料夾加 index.html，靜態主機才不會混淆 /codex 與 /codex.html。
  trailingSlash: true,
  // GitHub Pages 的網址是 /<repo 名稱>/，由部署流程帶入；本機開發時留空。
  basePath: process.env.BASE_PATH || undefined,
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
