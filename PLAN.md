# 茶脈 IAM 特訓：企劃與實作計畫

用一間虛構的 SaaS 公司當舞台，讓玩家親手修好一份又一份 GCP IAM 政策，從「誰能讀這個 bucket」一路學到 deny policy 與 Principal Access Boundary。

## 1. 目標

- **對象**：會用 GCP Console、但對 IAM 只有模糊概念的開發者與維運人員。
- **學完能做到**：看懂一份 allow policy、挑對角色與授權層級、替工作負載設計 service account、說明一個請求為何被允許或拒絕。
- **不做的事**：不連線真實 GCP、不需要帳號、不涵蓋 VPC Service Controls 與 Workspace 管理。

## 2. 虛構的 SaaS：茶脈 TeaPulse

茶脈是一套給手搖飲店用的雲端點單與銷售分析服務。玩家是剛到職的平台工程師，前任留下一堆「先給 Editor 再說」的權限。

```mermaid
flowchart TD
  ORG["組織 teapulse.example"]
  ORG --> PROD["資料夾 production"]
  ORG --> NON["資料夾 nonprod"]
  PROD --> P1["專案 teapulse-prod"]
  PROD --> P2["專案 teapulse-prod-jp"]
  NON --> P3["專案 teapulse-dev"]
  P1 --> R1["Cloud Run order-api"]
  P1 --> R2["Bucket 收據、菜單圖、薪資"]
  P1 --> R3["Secret payment-api-key"]
  P1 --> R4["BigQuery 資料集 sales"]
  P1 --> R5["Service accounts"]
  P2 --> R6["Cloud Run order-api-jp"]
  P3 --> R7["Cloud Run order-api-dev 與測試 bucket"]
```

同一組人物與資源貫穿所有關卡，玩家不必每關重新認識情境。

## 3. 核心玩法

手搖飲的杯身標籤寫著「品項、甜度、冰塊」；一筆 IAM 授權也剛好是「誰、什麼角色、什麼條件」，貼在某個資源上。遊戲把每筆 role binding 做成一張杯身標籤，玩家在資源樹上撕標籤、貼標籤。

```mermaid
flowchart LR
  A["讀工單與概念"] --> B["在資源樹上<br/>貼或撕標籤"]
  B --> C["送出驗證"]
  C --> D{"該通的都通<br/>該擋的都擋？"}
  D -- 否 --> E["看判定過程<br/>找出原因"]
  E --> B
  D -- 是 --> F["結算星星、XP<br/>對照 gcloud 指令"]
  F --> G["解鎖下一關"]
```

不是選擇題：每關都由一個小型 IAM 引擎實際計算結果，所以能過關的解法不只一種。

### 計分

| 星星 | 條件 | 想培養的習慣 |
|---|---|---|
| 第 1 顆 | 所有檢查通過 | 需求做對 |
| 第 2 顆 | 有效權限總數與標籤數不超過參考解 | 最小權限 |
| 第 3 顆 | 未看提示，且兩次內驗證通過 | 先想清楚再動手 |

主畫面是一條珍奶闖關路線，由白天的店面走到雙十二前夕的夜晚，走過的路段會流動珍珠。第一次來的玩家會先看到三頁故事提要，進過任何一關後就不再自動彈出。

XP 決定職稱，從「見習店員」升到「IAM 店長」。進度存在瀏覽器的 localStorage。

## 4. 關卡（由淺入深）

| 章 | 關 | 主題 | 情境 | 常見錯誤（會被檢查抓到） |
|---|---|---|---|---|
| 一、誰能做什麼 | 1 | 主體、角色、資源 | 客服要看收據 | 貼在專案上，連薪資都看得到 |
| | 2 | 基本角色太大 | 設計師有 Editor | 換成 Creator 後無法覆蓋檔案 |
| | 3 | 用群組授權 | 分析師到職與轉調 | 忘記撕掉離開者的個人授權 |
| 二、權限往下流 | 4 | 階層與繼承 | SRE 要看所有正式環境 | 逐一貼專案，新專案漏掉 |
| | 5 | allow 只加不減 | 外包看得到太多 | 只撕一層，上層仍在繼承 |
| | 6 | 自訂角色 | 個資刪除專員 | 預設角色都多給了 |
| 三、機器也有身分 | 7 | Service account | order-api 用預設帳號 | 沿用預設帳號與 Editor |
| | 8 | actAs | 工程師部署 Cloud Run | 在專案層給 Service Account User |
| | 9 | Workload Identity Federation | GitHub Actions 部署 | 信任整個 pool、留著舊金鑰 |
| 四、最後防線 | 10 | IAM Conditions | 外部稽核 | 沒有期限或沒限制路徑 |
| | 11 | Deny policy | 連 Owner 都不能建金鑰 | 忘了例外主體 |
| | 12 | Principal Access Boundary | 釣魚 bucket | 邊界畫太小，擋到自己人 |
| 總驗收 | 13 | 綜合 | 雙十二前夕健檢 | 全部 |

## 5. IAM 判定引擎

依照官方文件的三階段模型計算，並把每一步的理由顯示給玩家。

```mermaid
flowchart TD
  Q["請求：主體、權限、資源、時間"] --> P{"有適用的 PAB<br/>且資源不在範圍內？"}
  P -- 是 --> X["拒絕"]
  P -- 否 --> D{"符合 deny rule<br/>且不是例外主體？"}
  D -- 是 --> X
  D -- 否 --> L{"資源本身或上層<br/>有符合的 allow binding？"}
  L -- 否 --> X
  L -- 是 --> OK["允許"]
```

支援：群組展開、階層繼承、期限與物件路徑條件、自訂角色、「一個動作需要多個權限」、service account 模擬。

**刻意簡化**（遊戲內也會註明）：角色只收錄與關卡有關的權限；bucket 的基本角色存取視為直接包含；不模擬政策生效延遲、PAB enforcement version 與配額。

## 6. 技術架構

```mermaid
flowchart LR
  subgraph 靜態網站
    H["/ 關卡地圖"]
    L["/level/[id] 關卡"]
    C["頂列的全版彈窗<br/>觀念圖鑑、故事提要"]
  end
  L --> E["lib/iam 引擎<br/>純函式"]
  L --> S["lib/progress<br/>localStorage"]
  H --> S
  C --> DATA
  E --> DATA["data 關卡、角色、資源"]
  T["Vitest"] --> E
  T --> DATA
```

- Next.js App Router、TypeScript、Tailwind CSS，輸出純靜態檔，任何靜態主機都能放。
- 不需要後端、資料庫或登入。
- 引擎與 UI 分離；新增關卡只需要加一筆資料。

## 7. 驗證方式

1. **引擎單元測試**：繼承、群組、條件、deny、PAB 的優先順序。
2. **關卡測試**：每關的初始狀態必須過不了、參考解必須全過且拿到精簡星；常見錯誤必須失敗。
3. **瀏覽器實測**：從第 1 關玩到第 13 關，並檢查手機寬度。

## 8. 里程碑

1. 引擎與角色目錄
2. 13 關資料與測試
3. 關卡介面、地圖、圖鑑
4. 瀏覽器實測與修正
5. 推送到 GitHub

之後可以考慮：英文版、沙盒模式、排行榜。

## 9. 參考文件

- [IAM policy types](https://docs.cloud.google.com/iam/docs/policy-types)
- [Roles overview](https://docs.cloud.google.com/iam/docs/roles-overview)
- [IAM roles for Cloud Storage](https://docs.cloud.google.com/storage/docs/access-control/iam-roles)
- [Best practices for service accounts](https://docs.cloud.google.com/iam/docs/best-practices-service-accounts)
- [Workload Identity Federation with deployment pipelines](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines)
- [IAM Conditions](https://docs.cloud.google.com/iam/docs/conditions-overview)
- [Deny policies](https://docs.cloud.google.com/iam/docs/deny-overview)
- [Principal Access Boundary policies](https://docs.cloud.google.com/iam/docs/principal-access-boundary-policies)
