# 茶脈 IAM 特訓

用遊戲學 Google Cloud IAM。你是虛構手搖飲 SaaS「茶脈 TeaPulse」的新任平台工程師，要動手修好 13 份有問題的 IAM 政策，從第一筆 role binding 一路到 deny policy 與 Principal Access Boundary。

每一關都由內建的 IAM 引擎實際計算結果，過關的解法不只一種。過關後可以看到同一份政策在真實環境的 gcloud 寫法。

線上玩：https://ndy51405.github.io/learn-iam-game/

## 在本機玩

需要 Node.js 22 以上。

```bash
npm install
npm run dev
```

打開 http://localhost:3000 。進度存在瀏覽器裡，不需要帳號，也不會連線到 GCP。

## 指令

| 指令 | 用途 |
|---|---|
| `npm run dev` | 開發伺服器 |
| `npm run build` | 輸出靜態網站到 `out/` |
| `npm start` | 用本機伺服器開啟 `out/` |
| `npm test` | 引擎與關卡測試 |
| `npm run lint`、`npm run typecheck` | 靜態檢查 |

## 部署

推送到 `main` 後，`.github/workflows/deploy.yml` 會執行檢查與測試，再發布到 GitHub Pages。repo 的 Settings → Pages → Source 要選 GitHub Actions。

## 程式結構

| 位置 | 內容 |
|---|---|
| `src/lib/iam/engine.ts` | 單一權限的判定：PAB、deny、allow |
| `src/lib/iam/level.ts` | 執行驗收項目、計算星星 |
| `src/lib/iam/gcloud.ts` | 把政策翻成 gcloud 指令 |
| `src/data/levels.ts` | 關卡內容 |
| `src/data/roles.ts`、`world.ts` | 角色、人物與資源 |
| `src/components/` | 介面 |

新增關卡：在 `src/data/levels.ts` 加一筆資料，附上初始政策、參考解與驗收項目。測試會自動確認初始政策過不了、參考解能過關，而且玩家真的做得出來。

企劃與關卡設計請看 [PLAN.md](PLAN.md)。

## 與真實 IAM 的差異

角色只收錄關卡用到的權限，也不模擬政策生效延遲、配額與 PAB enforcement version。正式環境請以 [Google Cloud 官方文件](https://docs.cloud.google.com/iam/docs/overview)為準。
