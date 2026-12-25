import type { Check, Need } from "@/lib/iam/level";
import type { Binding, Condition, PolicyState } from "@/lib/iam/types";
import { CUSTOM_ROLE_ID } from "./roles";

export type Feature = "condition" | "deny" | "pab" | "custom";

export interface Setting {
  key: string;
  label: string;
  help: string;
  options: { value: string; label: string }[];
}

export interface Level {
  id: string;
  chapter: number;
  title: string;
  concept: string;
  now: string;
  /** 工單 */
  ticket: { from: string; body: string[] };
  /** 開場的觀念說明 */
  lesson: string[];
  resources: string[];
  principals: string[];
  roles: string[];
  features?: Feature[];
  settings?: Setting[];
  conditionOptions?: {
    before: { value: string; label: string }[];
    prefix: string[];
  };
  customOptions?: string[];
  denyOptions?: { denied: string[]; exception: string[]; permission: string[]; attachedTo: string[] };
  pabOptions?: { principalSet: string[]; eligible: string[] };
  samples?: { times?: string[]; objects?: Record<string, string[]> };
  initial: PolicyState;
  solution: PolicyState;
  checks: Check[];
  hints: string[];
  /** 過關後的重點 */
  takeaways: string[];
  docs: { label: string; url: string }[];
}

export const CHAPTERS = [
  { id: 1, title: "誰能做什麼", blurb: "主體、角色、資源，三樣湊齊才算一筆授權。" },
  { id: 2, title: "權限往下流", blurb: "貼得越高，流得越遠。" },
  { id: 3, title: "機器也有身分", blurb: "程式不該借用人的帳號，也不該帶著鑰匙到處跑。" },
  { id: 4, title: "最後防線", blurb: "就算有人貼錯標籤，也要擋得下來。" },
  { id: 5, title: "總驗收", blurb: "雙十二前夕，把學過的全部用上。" },
];

const DOCS = "https://docs.cloud.google.com";
const NOW = "2026-12-07T10:00:00+08:00";

let sequence = 0;
function bind(
  principal: string,
  role: string,
  resource: string,
  extra: { condition?: Condition; locked?: string } = {},
): Binding {
  sequence += 1;
  return { id: `b${sequence}`, principal, role, resource, ...extra };
}

function policy(bindings: Binding[], rest: Partial<Omit<PolicyState, "bindings">> = {}): PolicyState {
  return { bindings, denies: [], pabs: [], customPermissions: [], settings: {}, ...rest };
}

function can(
  id: string,
  principal: Check["principal"],
  label: string,
  needs: Need[],
  extra: Partial<Check> = {},
): Check {
  return { id, principal, label, needs, expect: "allow", ...extra };
}

function cannot(
  id: string,
  principal: Check["principal"],
  label: string,
  needs: Need[],
  extra: Partial<Check> = {},
): Check {
  return { id, principal, label, needs, expect: "deny", ...extra };
}

const need = (permission: string, resource: string, extra: Partial<Need> = {}): Need => ({
  permission,
  resource,
  ...extra,
});

const RUNTIME_SETTING: Setting = {
  key: "runtime",
  label: "order-api 的執行身分",
  help: "Cloud Run 服務會用這個 service account 呼叫其他 API。",
  options: [
    { value: "sa-default", label: "Compute Engine 預設帳號" },
    { value: "sa-order", label: "order-api 專用帳號" },
  ],
};

const KEY_SETTING: Setting = {
  key: "deployerKey",
  label: "deployer 的 JSON 金鑰",
  help: "目前存在 GitHub Secrets，上個月也被貼進聊天室過。",
  options: [
    { value: "active", label: "保留" },
    { value: "deleted", label: "刪除" },
  ],
};

const AUDIT_CONDITION: Condition = { before: "2027-02-01T00:00:00+08:00", prefix: "2026-Q4/" };
const AUDIT_OPTIONS: Level["conditionOptions"] = {
  before: [
    { value: "2026-12-31T00:00:00+08:00", label: "2026-12-31 前" },
    { value: "2027-02-01T00:00:00+08:00", label: "2027-02-01 前" },
    { value: "2028-01-01T00:00:00+08:00", label: "2028-01-01 前" },
  ],
  prefix: ["2026-", "2026-Q3/", "2026-Q4/"],
};

export const LEVELS: Level[] = [
  {
    id: "1",
    chapter: 1,
    title: "第一張標籤",
    concept: "主體、角色、資源",
    now: NOW,
    ticket: {
      from: "Mia，客服專員",
      body: [
        "嗨，新同事！顧客打來說收據金額怪怪的，可是我打不開收據檔案。",
        "可以幫我開權限嗎？我只需要看，不需要改。",
      ],
    },
    lesson: [
      "IAM 的授權就是一句話：**誰**（主體）在**哪裡**（資源）可以**做什麼**（角色）。這三樣合起來叫 role binding。",
      "在茶脈，每筆 binding 都是一張杯身標籤。選一個資源，貼上寫著「誰 × 角色」的標籤，授權就生效。",
      "你不能直接把單一權限給人。權限會打包成角色，再把角色授予主體。",
    ],
    resources: ["org", "prod", "p-prod", "receipts", "payroll"],
    principals: ["mia", "luna"],
    roles: ["roles/storage.objectViewer", "roles/storage.objectCreator", "roles/storage.objectAdmin"],
    initial: policy([]),
    solution: policy([bind("mia", "roles/storage.objectViewer", "receipts")]),
    checks: [
      can("read", "mia", "Mia 打開顧客收據", [need("storage.objects.get", "receipts")]),
      cannot("delete", "mia", "Mia 刪除收據", [need("storage.objects.delete", "receipts")]),
      cannot("payroll", "mia", "Mia 打開員工薪資", [need("storage.objects.get", "payroll")]),
    ],
    hints: [
      "收據放在 teapulse-receipts 這個 bucket。標籤可以直接貼在 bucket 上，不必貼在整個專案。",
      "只看不改，選名字裡有 Viewer 的角色。",
    ],
    takeaways: [
      "一筆授權由主體、角色、資源組成，缺一不可。",
      "預設是拒絕。沒有標籤允許的動作，一律不能做。",
      "把角色貼在最小的資源上，薪資 bucket 就不會跟著曝光。",
    ],
    docs: [{ label: "IAM 總覽", url: `${DOCS}/iam/docs/overview` }],
  },
  {
    id: "2",
    chapter: 1,
    title: "先給 Editor 再說",
    concept: "基本角色與預先定義角色",
    now: NOW,
    ticket: {
      from: "Luna，菜單設計師",
      body: [
        "前任工程師說「先給你 Editor，比較省事」。結果我昨天差點把點單服務刪掉，嚇死。",
        "我的工作只有上傳新菜單圖，還有換掉舊圖。",
      ],
    },
    lesson: [
      "Owner、Editor、Viewer 是舊版**基本角色**，一貼就涵蓋專案裡大多數服務。官方文件建議正式環境不要用。",
      "**預先定義角色**由 Google 維護，針對單一服務設計，例如 Storage Object User。",
      "小知識：在 Cloud Storage 覆蓋同名檔案，除了 `storage.objects.create`，還需要 `storage.objects.delete`。",
    ],
    resources: ["org", "prod", "p-prod", "menu", "receipts", "order-api"],
    principals: ["luna", "mia"],
    roles: [
      "roles/editor",
      "roles/viewer",
      "roles/storage.objectViewer",
      "roles/storage.objectCreator",
      "roles/storage.objectUser",
      "roles/storage.objectAdmin",
    ],
    initial: policy([
      bind("luna", "roles/editor", "p-prod"),
      bind("mia", "roles/storage.objectViewer", "receipts", { locked: "上一關的成果" }),
    ]),
    solution: policy([
      bind("mia", "roles/storage.objectViewer", "receipts"),
      bind("luna", "roles/storage.objectUser", "menu"),
    ]),
    checks: [
      can("upload", "luna", "Luna 上傳新的菜單圖", [need("storage.objects.create", "menu")]),
      can("replace", "luna", "Luna 覆蓋同名的舊圖", [
        need("storage.objects.create", "menu"),
        need("storage.objects.delete", "menu"),
      ]),
      cannot("receipts", "luna", "Luna 打開顧客收據", [need("storage.objects.get", "receipts")]),
      cannot("service", "luna", "Luna 刪除 order-api 服務", [need("run.services.delete", "order-api")]),
      cannot("acl", "luna", "Luna 更改菜單圖的存取權", [need("storage.objects.setIamPolicy", "menu")]),
    ],
    hints: [
      "先撕掉專案上的 Editor。它還在的話，其他標籤貼得再精準也沒用。",
      "Object Creator 只能新增，不能覆蓋。Object Admin 又多了改權限的能力。",
    ],
    takeaways: [
      "基本角色範圍太大，正式環境請改用預先定義角色。",
      "新增與覆蓋是不同的權限需求，挑角色前先列出實際動作。",
      "Google 另外推出了 Admin、Writer、Reader 這組新版基本角色，支援 IAM Conditions，但一樣很寬。",
    ],
    docs: [
      { label: "角色總覽", url: `${DOCS}/iam/docs/roles-overview` },
      { label: "Cloud Storage 的 IAM 角色", url: `${DOCS}/storage/docs/access-control/iam-roles` },
    ],
  },
  {
    id: "3",
    chapter: 1,
    title: "人會來，人會走",
    concept: "用群組授權",
    now: NOW,
    ticket: {
      from: "Ana，資料分析師",
      body: [
        "下週 Noah 要報到，他已經在 data-analysts 群組裡了，希望第一天就能查銷售資料。",
        "對了，Kai 上個月轉去行銷部。他應該不用再看這些數字了吧？",
      ],
    },
    lesson: [
      "把角色授予**群組**，成員異動時只要改群組名單，IAM 政策不必動。",
      "在 BigQuery 跑查詢要兩個角色：在專案上執行工作的 **Job User**，以及讀取資料的 **Data Viewer**。",
      "個人授權很容易被遺忘。人離開群組後，之前直接貼給他的標籤仍然有效。",
    ],
    resources: ["org", "prod", "p-prod", "sales"],
    principals: ["ana", "noah", "kai", "g-analysts"],
    roles: [
      "roles/bigquery.dataViewer",
      "roles/bigquery.dataEditor",
      "roles/bigquery.jobUser",
      "roles/viewer",
    ],
    initial: policy([
      bind("ana", "roles/bigquery.jobUser", "p-prod"),
      bind("ana", "roles/bigquery.dataViewer", "sales"),
      bind("kai", "roles/bigquery.jobUser", "p-prod"),
      bind("kai", "roles/bigquery.dataViewer", "sales"),
    ]),
    solution: policy([
      bind("g-analysts", "roles/bigquery.jobUser", "p-prod"),
      bind("g-analysts", "roles/bigquery.dataViewer", "sales"),
    ]),
    checks: [
      can("ana", "ana", "Ana 查詢銷售資料", [
        need("bigquery.jobs.create", "p-prod"),
        need("bigquery.tables.getData", "sales"),
      ]),
      can("noah", "noah", "Noah 報到第一天查詢銷售資料", [
        need("bigquery.jobs.create", "p-prod"),
        need("bigquery.tables.getData", "sales"),
      ]),
      cannot("kai", "kai", "Kai 讀取銷售資料", [need("bigquery.tables.getData", "sales")]),
      cannot("edit", "ana", "Ana 改寫銷售資料", [need("bigquery.tables.updateData", "sales")]),
    ],
    hints: [
      "貼給 data-analysts 群組，Ana 和 Noah 就同時涵蓋了。",
      "Job User 貼在專案，Data Viewer 貼在 sales 資料集。舊的個人標籤都可以撕掉。",
    ],
    takeaways: [
      "以職務群組授權，到職、轉調、離職都只需要改群組。",
      "一個動作可能需要多個角色，而且貼在不同層級。",
      "定期清查個人授權，這是最常見的殘留權限來源。",
    ],
    docs: [
      { label: "IAM 主體", url: `${DOCS}/iam/docs/principals-overview` },
      { label: "BigQuery 的 IAM", url: `${DOCS}/bigquery/docs/control-access-to-resources-iam` },
    ],
  },
  {
    id: "4",
    chapter: 2,
    title: "半夜三點的日本站",
    concept: "資源階層與繼承",
    now: NOW,
    ticket: {
      from: "Sam，值班 SRE",
      body: [
        "昨晚日本站掛了，我卻連服務狀態都看不到。我需要能查看所有正式站的 Cloud Run。",
        "下個月韓國站也要開，拜託別讓我再等一次權限。稽核規定值班帳號不能碰開發環境。",
      ],
    },
    lesson: [
      "Google Cloud 的資源是一棵樹：組織、資料夾、專案、資源。",
      "貼在上層的 allow 標籤會**往下繼承**。貼在資料夾上，裡面所有專案都適用，包含之後才建立的。",
      "所以要選「剛好涵蓋需求」的那一層：太低會漏掉，太高會溢出。",
    ],
    resources: [
      "org",
      "prod",
      "p-prod",
      "order-api",
      "p-jp",
      "order-api-jp",
      "p-kr",
      "order-api-kr",
      "nonprod",
      "p-dev",
      "order-api-dev",
    ],
    principals: ["sam", "g-sre", "leo"],
    roles: ["roles/viewer", "roles/run.viewer", "roles/run.developer", "roles/run.admin"],
    initial: policy([bind("g-sre", "roles/run.viewer", "p-prod")]),
    solution: policy([bind("g-sre", "roles/run.viewer", "prod")]),
    checks: [
      can("tw", "sam", "Sam 查看台灣站 order-api", [need("run.services.get", "order-api")]),
      can("jp", "sam", "Sam 查看日本站 order-api-jp", [need("run.services.get", "order-api-jp")]),
      can("kr", "sam", "韓國站開站當天，Sam 查看 order-api-kr", [
        need("run.services.get", "order-api-kr"),
      ]),
      cannot("dev", "sam", "Sam 查看開發站 order-api-dev", [need("run.services.get", "order-api-dev")]),
      cannot("change", "sam", "Sam 修改台灣站設定", [need("run.services.update", "order-api")]),
    ],
    hints: [
      "台灣、日本、韓國三個專案有共同的上層。",
      "貼在 production 資料夾。貼到組織的話，nonprod 也會一起繼承。",
    ],
    takeaways: [
      "allow policy 會沿著組織、資料夾、專案、資源往下繼承。",
      "用資料夾分開正式與非正式環境，授權邊界就跟著清楚。",
      "上層已經涵蓋時，下層的重複標籤可以撕掉。",
    ],
    docs: [
      {
        label: "用資源階層控管存取權",
        url: `${DOCS}/iam/docs/resource-hierarchy-access-control`,
      },
    ],
  },
  {
    id: "5",
    chapter: 2,
    title: "外包看太多",
    concept: "allow 只會累加",
    now: NOW,
    ticket: {
      from: "Sofia，資安負責人",
      body: [
        "外包攝影師 Max 竟然讀得到顧客收據。他只需要看菜單圖，確認拍攝風格。",
        "我已經在菜單 bucket 上給了他 Object Viewer，為什麼他還是看得到別的東西？",
      ],
    },
    lesson: [
      "一個資源的有效政策，是它自己的政策加上所有上層政策的**聯集**。",
      "在下層貼一張比較小的標籤，不會縮小上層給的權限。allow 只能加，不能減。",
      "要收回權限，就得找到當初授權的那一層，把標籤撕掉。",
    ],
    resources: ["org", "prod", "p-prod", "menu", "receipts", "nonprod", "p-dev", "dev-uploads"],
    principals: ["max", "luna"],
    roles: ["roles/viewer", "roles/storage.objectViewer", "roles/storage.objectUser"],
    initial: policy([
      bind("max", "roles/storage.objectViewer", "org"),
      bind("max", "roles/viewer", "prod"),
      bind("max", "roles/storage.objectViewer", "menu"),
      bind("luna", "roles/storage.objectUser", "menu", { locked: "Luna 的工作需要" }),
    ]),
    solution: policy([
      bind("max", "roles/storage.objectViewer", "menu"),
      bind("luna", "roles/storage.objectUser", "menu"),
    ]),
    checks: [
      can("menu", "max", "Max 打開菜單圖", [need("storage.objects.get", "menu")]),
      cannot("receipts", "max", "Max 打開顧客收據", [need("storage.objects.get", "receipts")]),
      cannot("dev", "max", "Max 打開開發站的測試檔案", [need("storage.objects.get", "dev-uploads")]),
      can("luna", "luna", "Luna 更新菜單圖", [need("storage.objects.create", "menu")]),
    ],
    hints: [
      "從收據 bucket 往上看，每一層都檢查一次有沒有 Max 的標籤。",
      "組織和 production 資料夾上各有一張。只撕一張，另一張仍然會繼承下來。",
    ],
    takeaways: [
      "有效權限是各層 allow 的聯集，下層無法扣掉上層給的權限。",
      "同一個權限可能有好幾個來源，要全部找出來才算收回。",
      "真實環境可以用 Policy Troubleshooter 和 Policy Analyzer 追查來源。",
    ],
    docs: [
      { label: "了解 allow policy", url: `${DOCS}/iam/docs/allow-policies` },
      { label: "疑難排解 IAM 權限", url: `${DOCS}/policy-intelligence/docs/troubleshoot-access` },
    ],
  },
  {
    id: "6",
    chapter: 2,
    title: "請刪除我的個資",
    concept: "自訂角色",
    now: NOW,
    ticket: {
      from: "Rita，個資刪除專員",
      body: [
        "顧客要求刪除個資時，系統會給我一個收據檔案的完整路徑。我要打開確認，然後刪掉。",
        "法務要求我不能瀏覽整份清單，也不能新增檔案。找得到剛好的角色嗎？",
      ],
    },
    lesson: [
      "先找預先定義角色。真的沒有剛好的，才建立**自訂角色**，自己挑權限。",
      "自訂角色可以建立在組織或專案層級，不能建立在資料夾層級。",
      "代價是要自己維護：服務推出新權限時，Google 不會替你更新。",
    ],
    resources: ["org", "prod", "p-prod", "receipts", "menu"],
    principals: ["rita", "mia"],
    roles: [
      "roles/storage.objectViewer",
      "roles/storage.objectUser",
      "roles/storage.objectAdmin",
      CUSTOM_ROLE_ID,
    ],
    features: ["custom"],
    customOptions: [
      "storage.objects.get",
      "storage.objects.list",
      "storage.objects.create",
      "storage.objects.update",
      "storage.objects.delete",
      "storage.objects.setIamPolicy",
    ],
    initial: policy([bind("mia", "roles/storage.objectViewer", "receipts", { locked: "客服需要" })]),
    solution: policy(
      [
        bind("mia", "roles/storage.objectViewer", "receipts"),
        bind("rita", CUSTOM_ROLE_ID, "receipts"),
      ],
      { customPermissions: ["storage.objects.get", "storage.objects.delete"] },
    ),
    checks: [
      can("get", "rita", "Rita 打開指定的收據", [need("storage.objects.get", "receipts")]),
      can("delete", "rita", "Rita 刪除指定的收據", [need("storage.objects.delete", "receipts")]),
      cannot("list", "rita", "Rita 列出所有收據", [need("storage.objects.list", "receipts")]),
      cannot("create", "rita", "Rita 新增檔案", [need("storage.objects.create", "receipts")]),
      cannot("menu", "rita", "Rita 刪除菜單圖", [need("storage.objects.delete", "menu")]),
    ],
    hints: [
      "Object User 能讀能刪，但也能列出和新增，所以預先定義角色都不合用。",
      "在自訂角色勾選 get 和 delete，再把它貼給 Rita，貼在收據 bucket 上。",
    ],
    takeaways: [
      "自訂角色讓權限剛好合身，但維護成本由你承擔。",
      "`get` 與 `list` 是兩個權限：知道路徑能打開，不代表能瀏覽清單。",
      "角色決定能做什麼，貼的位置決定範圍，兩者都要縮小。",
    ],
    docs: [{ label: "角色總覽（含自訂角色）", url: `${DOCS}/iam/docs/roles-overview` }],
  },
  {
    id: "7",
    chapter: 3,
    title: "點單服務是誰？",
    concept: "Service account",
    now: NOW,
    ticket: {
      from: "Leo，後端工程師",
      body: [
        "order-api 上線後一直讀不到金流金鑰。奇怪，它用的帳號明明有 Editor 啊？",
        "它的工作很單純：讀金鑰、付款後寫入一張新收據。",
      ],
    },
    lesson: [
      "**Service account** 是給程式用的身分。它既是主體（可以被授權），也是資源（可以控管誰能使用它）。",
      "Compute Engine 預設帳號可能帶著 Editor，而且許多工作負載共用。官方建議每個應用程式使用專屬帳號。",
      "Editor 看似萬能，卻不包含 `secretmanager.versions.access`，所以讀不到機密內容。",
    ],
    resources: ["org", "prod", "p-prod", "order-api", "payment-key", "receipts"],
    principals: ["sa-default", "sa-order"],
    roles: [
      "roles/editor",
      "roles/secretmanager.viewer",
      "roles/secretmanager.secretAccessor",
      "roles/storage.objectCreator",
      "roles/storage.objectUser",
    ],
    settings: [RUNTIME_SETTING],
    initial: policy([bind("sa-default", "roles/editor", "p-prod")], {
      settings: { runtime: "sa-default" },
    }),
    solution: policy(
      [
        bind("sa-order", "roles/secretmanager.secretAccessor", "payment-key"),
        bind("sa-order", "roles/storage.objectCreator", "receipts"),
      ],
      { settings: { runtime: "sa-order" } },
    ),
    checks: [
      can("secret", { setting: "runtime" }, "order-api 讀取金流金鑰內容", [
        need("secretmanager.versions.access", "payment-key"),
      ]),
      can("write", { setting: "runtime" }, "order-api 寫入新收據", [
        need("storage.objects.create", "receipts"),
      ]),
      cannot("read", { setting: "runtime" }, "order-api 被入侵後，翻閱舊收據", [
        need("storage.objects.get", "receipts"),
      ]),
      cannot("default", "sa-default", "其他共用預設帳號的程式刪除收據", [
        need("storage.objects.delete", "receipts"),
      ]),
    ],
    hints: [
      "先在「執行環境設定」把 order-api 換成專用帳號，再替專用帳號貼標籤。",
      "Secret Accessor 貼在金鑰上，Object Creator 貼在收據 bucket。最後撕掉預設帳號的 Editor。",
    ],
    takeaways: [
      "一個應用程式配一個 service account，權限與稽核紀錄才分得清楚。",
      "不要沿用帶著 Editor 的預設帳號。",
      "2024 年 5 月 3 日之後建立的組織，預設就會阻止自動授予 Editor。較早的組織要自己檢查。",
    ],
    docs: [
      {
        label: "Service account 最佳做法",
        url: `${DOCS}/iam/docs/best-practices-service-accounts`,
      },
      {
        label: "限制 service account 的組織政策",
        url: `${DOCS}/organization-policy/restrict-service-accounts`,
      },
    ],
  },
  {
    id: "8",
    chapter: 3,
    title: "借用別人的名牌",
    concept: "actAs 與 Service Account User",
    now: NOW,
    ticket: {
      from: "Leo，後端工程師",
      body: [
        "我要部署 order-api 新版本，結果出現 `iam.serviceAccounts.actAs` 被拒絕。",
        "同事叫我直接在專案上拿 Service Account User，這樣好嗎？",
      ],
    },
    lesson: [
      "部署 Cloud Run 時，你等於讓服務以某個 service account 的身分執行，所以需要對那個帳號的 **actAs** 權限。",
      "沒有這道關卡的話，任何能部署的人都能借用高權限帳號，讓自己升級。",
      "在專案層授予 Service Account User，等於能借用專案裡**所有**帳號，包含帳務管理帳號。",
    ],
    resources: ["org", "prod", "p-prod", "order-api", "images", "sa-order", "sa-billing"],
    principals: ["leo", "g-engineers"],
    roles: [
      "roles/run.viewer",
      "roles/run.developer",
      "roles/run.admin",
      "roles/iam.serviceAccountUser",
      "roles/artifactregistry.reader",
    ],
    initial: policy([
      bind("leo", "roles/artifactregistry.reader", "images", { locked: "下載映像檔需要" }),
      bind("leo", "roles/run.viewer", "p-prod"),
    ]),
    solution: policy([
      bind("leo", "roles/artifactregistry.reader", "images"),
      bind("leo", "roles/run.developer", "order-api"),
      bind("leo", "roles/iam.serviceAccountUser", "sa-order"),
    ]),
    checks: [
      can("deploy", "leo", "Leo 部署 order-api 新版本", [
        need("run.services.update", "order-api"),
        need("artifactregistry.repositories.downloadArtifacts", "images"),
        need("iam.serviceAccounts.actAs", "sa-order"),
      ]),
      cannot("billing", "leo", "Leo 讓服務以 billing-admin 身分執行", [
        need("iam.serviceAccounts.actAs", "sa-billing"),
      ]),
      cannot("public", "leo", "Leo 更改 order-api 的 IAM 政策", [
        need("run.services.setIamPolicy", "order-api"),
      ]),
    ],
    hints: [
      "部署需要三個權限，映像檔的部分已經有了。還差修改服務，以及借用執行身分。",
      "Service account 也是資源。把 Service Account User 直接貼在 order-api@ 這個帳號上。",
    ],
    takeaways: [
      "掛載 service account 需要 `iam.serviceAccounts.actAs`，這是防止權限提升的關卡。",
      "Service Account User 要貼在單一帳號上，不要貼在專案上。",
      "Run Developer 能部署但不能改 IAM 政策，職責因此分開。",
    ],
    docs: [
      { label: "Cloud Run 的 IAM 角色", url: `${DOCS}/run/docs/reference/iam/roles` },
      {
        label: "Service account 最佳做法",
        url: `${DOCS}/iam/docs/best-practices-service-accounts`,
      },
    ],
  },
  {
    id: "9",
    chapter: 3,
    title: "聊天室裡的金鑰",
    concept: "Workload Identity Federation",
    now: NOW,
    ticket: {
      from: "Sofia，資安負責人",
      body: [
        "有人把 deployer 的 JSON 金鑰貼進聊天室。任何拿到它的人都能部署我們的服務！",
        "GitHub Actions 還是要能自動部署，但我不想再看到任何金鑰檔。只有 order-api 這個 repo 可以部署。",
      ],
    },
    lesson: [
      "金鑰檔不會自己過期，誰拿到誰就能用。官方建議盡量不要使用。",
      "**Workload Identity Federation** 讓 GitHub Actions 拿自己的 OIDC 權杖，換取短期的 Google Cloud 權杖，全程沒有金鑰。",
      "授權對象是 **principalSet**，可以指定整個 pool，也可以只限某個屬性，例如 `repository_id`。用數字 ID 比名稱安全，因為名稱刪除後可能被別人重新註冊。",
    ],
    resources: ["org", "prod", "p-prod", "order-api", "images", "sa-deployer", "sa-order"],
    principals: ["gh-order", "gh-landing", "wif-pool", "wif-repo", "sa-deployer"],
    roles: [
      "roles/iam.workloadIdentityUser",
      "roles/iam.serviceAccountUser",
      "roles/run.developer",
    ],
    settings: [KEY_SETTING],
    initial: policy(
      [
        bind("sa-deployer", "roles/run.developer", "order-api", { locked: "部署需要" }),
        bind("sa-deployer", "roles/iam.serviceAccountUser", "sa-order", { locked: "部署需要" }),
        bind("sa-deployer", "roles/artifactregistry.reader", "images", { locked: "部署需要" }),
      ],
      { settings: { deployerKey: "active" } },
    ),
    solution: policy(
      [
        bind("sa-deployer", "roles/run.developer", "order-api"),
        bind("sa-deployer", "roles/iam.serviceAccountUser", "sa-order"),
        bind("sa-deployer", "roles/artifactregistry.reader", "images"),
        bind("wif-repo", "roles/iam.workloadIdentityUser", "sa-deployer"),
      ],
      { settings: { deployerKey: "deleted" } },
    ),
    checks: [
      can("deploy", "gh-order", "order-api repo 的工作流程自動部署", [
        need("iam.serviceAccounts.getAccessToken", "sa-deployer"),
        need("run.services.update", "order-api", { as: "sa-deployer" }),
        need("artifactregistry.repositories.downloadArtifacts", "images", { as: "sa-deployer" }),
        need("iam.serviceAccounts.actAs", "sa-order", { as: "sa-deployer" }),
      ]),
      cannot("other", "gh-landing", "landing-page repo 取得 deployer 的權杖", [
        need("iam.serviceAccounts.getAccessToken", "sa-deployer"),
      ]),
      cannot(
        "leak",
        "sa-deployer",
        "撿到金鑰的人部署 order-api",
        [need("run.services.update", "order-api")],
        {
          credential: {
            setting: "deployerKey",
            value: "active",
            revoked: "金鑰已刪除，連認證都過不了。",
          },
        },
      ),
    ],
    hints: [
      "先在「執行環境設定」刪除金鑰，外洩的那份就失效了。",
      "把 Workload Identity User 貼在 deployer@ 這個帳號上，對象選「只有 order-api repo」。",
    ],
    takeaways: [
      "外部工作負載用聯合身分換短期權杖，不需要金鑰檔。",
      "不要信任整個 pool。用 `repository_id` 這類不會被重複使用的屬性縮小範圍。",
      "真實設定時，provider 上還要加 attribute condition，只接受你自己 GitHub 組織的權杖。",
      "目標服務支援時，也可以直接把資源角色授予 principalSet，連 service account 都不必經過。",
    ],
    docs: [
      {
        label: "在部署流程使用 Workload Identity Federation",
        url: `${DOCS}/iam/docs/workload-identity-federation-with-deployment-pipelines`,
      },
      {
        label: "Workload Identity Federation 最佳做法",
        url: `${DOCS}/iam/docs/best-practices-for-using-workload-identity-federation`,
      },
    ],
  },
  {
    id: "10",
    chapter: 4,
    title: "只借到一月底",
    concept: "IAM Conditions",
    now: NOW,
    ticket: {
      from: "Ivy，外部稽核員",
      body: [
        "您好，我負責查核貴公司 2026 年第四季的收據，工作到 2027 年 1 月 31 日為止。",
        "檔案放在 `2026-Q4/` 路徑下。其他季度不在查核範圍，請不要開放給我。",
      ],
    },
    lesson: [
      "標籤上可以加註**條件**，像是「2027-02-01 前」或「路徑開頭是 2026-Q4/」。條件不成立，這張標籤就當作不存在。",
      "條件用 CEL 撰寫，例如 `request.time < timestamp('2027-02-01T00:00:00+08:00')`。",
      "舊版基本角色不能加條件。如果同一個人另有一張沒條件的同角色標籤，加條件也不會有效果。",
    ],
    resources: ["org", "prod", "p-prod", "receipts", "payroll"],
    principals: ["ivy", "mia"],
    roles: ["roles/viewer", "roles/storage.objectViewer", "roles/storage.objectUser"],
    features: ["condition"],
    conditionOptions: AUDIT_OPTIONS,
    samples: {
      times: ["2027-01-15T10:00:00+08:00", "2027-02-10T10:00:00+08:00", "2027-06-01T10:00:00+08:00"],
      objects: { receipts: ["2026-Q3/0915.pdf", "2026-Q4/1212.pdf", "2027-Q1/0101.pdf"] },
    },
    initial: policy([
      bind("ivy", "roles/storage.objectViewer", "receipts"),
      bind("mia", "roles/storage.objectViewer", "receipts", { locked: "客服需要" }),
    ]),
    solution: policy([
      bind("mia", "roles/storage.objectViewer", "receipts"),
      bind("ivy", "roles/storage.objectViewer", "receipts", { condition: AUDIT_CONDITION }),
    ]),
    checks: [
      can(
        "during",
        "ivy",
        "1 月 15 日，Ivy 打開第四季收據",
        [need("storage.objects.get", "receipts", { object: "2026-Q4/1212.pdf" })],
        { time: "2027-01-15T10:00:00+08:00" },
      ),
      cannot(
        "q3",
        "ivy",
        "1 月 15 日，Ivy 打開第三季收據",
        [need("storage.objects.get", "receipts", { object: "2026-Q3/0915.pdf" })],
        { time: "2027-01-15T10:00:00+08:00" },
      ),
      cannot(
        "after",
        "ivy",
        "2 月 10 日，Ivy 再次打開第四季收據",
        [need("storage.objects.get", "receipts", { object: "2026-Q4/1212.pdf" })],
        { time: "2027-02-10T10:00:00+08:00" },
      ),
      can("mia", "mia", "Mia 打開第三季收據", [
        need("storage.objects.get", "receipts", { object: "2026-Q3/0915.pdf" }),
      ]),
    ],
    hints: [
      "Ivy 現有的標籤沒有條件，要先撕掉，再貼一張有條件的。",
      "期限選 2027-02-01 前，路徑選 2026-Q4/，兩個條件要同時設定。",
    ],
    takeaways: [
      "條件能限制時間與資源名稱，到期後自動失效，不必等人記得撕標籤。",
      "bucket 要啟用 uniform bucket-level access，才能在它的政策上加條件。",
      "列出清單是對 bucket 的操作，只比對物件路徑的條件不會放行 `storage.objects.list`。",
      "需要申請、核准流程的臨時權限，可以用 Privileged Access Manager。",
    ],
    docs: [
      { label: "IAM Conditions 總覽", url: `${DOCS}/iam/docs/conditions-overview` },
      { label: "Privileged Access Manager", url: `${DOCS}/iam/docs/pam-overview` },
    ],
  },
  {
    id: "11",
    chapter: 4,
    title: "Owner 也不行",
    concept: "Deny policy",
    now: NOW,
    ticket: {
      from: "Sofia，資安負責人",
      body: [
        "金鑰事件之後，我要一條鐵律：全公司誰都不能建立 service account 金鑰，就算是專案 Owner 也一樣。以後新來的人也適用。",
        "唯一例外是我們 security 群組，緊急時要能處理。",
      ],
    },
    lesson: [
      "專案 Owner 的角色本來就包含建立金鑰。撕掉 Owner 會影響工作，allow 又只能加不能減，這時就需要 **deny policy**。",
      "Deny 比 allow 先判定。只要符合 deny rule，有再多 allow 都沒用。",
      "Deny rule 可以設定**例外主體**，並附加在組織、資料夾或專案上，往下繼承。",
    ],
    resources: ["org", "prod", "p-prod", "sa-order", "nonprod", "p-dev", "sa-dev", "order-api-dev"],
    principals: ["leo", "dana", "sofia", "g-engineers", "g-security"],
    roles: ["roles/iam.serviceAccountKeyAdmin"],
    features: ["deny"],
    denyOptions: {
      denied: ["g-engineers", "everyone"],
      exception: ["g-security", "g-engineers"],
      permission: [
        "iam.serviceAccountKeys.create",
        "iam.serviceAccounts.actAs",
        "run.services.update",
      ],
      attachedTo: ["org", "prod", "nonprod", "p-prod", "p-dev"],
    },
    initial: policy([
      bind("leo", "roles/owner", "p-dev", { locked: "開發站負責人" }),
      bind("dana", "roles/owner", "p-prod", { locked: "正式站負責人" }),
      bind("g-security", "roles/iam.serviceAccountKeyAdmin", "org", { locked: "緊急處理用" }),
    ]),
    solution: policy(
      [
        bind("leo", "roles/owner", "p-dev"),
        bind("dana", "roles/owner", "p-prod"),
        bind("g-security", "roles/iam.serviceAccountKeyAdmin", "org"),
      ],
      {
        denies: [
          {
            id: "d-solution",
            denied: "everyone",
            exception: "g-security",
            permission: "iam.serviceAccountKeys.create",
            attachedTo: "org",
          },
        ],
      },
    ),
    checks: [
      cannot("leo", "leo", "Leo（開發站 Owner）建立金鑰", [need("iam.serviceAccountKeys.create", "sa-dev")]),
      cannot("dana", "dana", "Dana（正式站 Owner）建立金鑰", [
        need("iam.serviceAccountKeys.create", "sa-order"),
      ]),
      can("sofia", "sofia", "Sofia 緊急輪替時建立金鑰", [
        need("iam.serviceAccountKeys.create", "sa-order"),
      ]),
      can("work", "leo", "Leo 照常更新 order-api-dev", [need("run.services.update", "order-api-dev")]),
    ],
    hints: [
      "Dana 不在 engineers 群組裡。要涵蓋以後的所有人，對象就不能只選群組。",
      "拒絕「所有主體」、例外「security 群組」、權限選 serviceAccountKeys.create，附加在組織上。",
    ],
    takeaways: [
      "Deny 優先於 allow，適合用來設定不可跨越的護欄。",
      "務必規劃例外主體，否則緊急時連自己都被鎖在外面。",
      "並非所有權限都能放進 deny policy，使用前要查支援清單。",
      "針對金鑰，也可以用組織政策 `iam.managed.disableServiceAccountKeyCreation` 從源頭停用。",
    ],
    docs: [
      { label: "Deny policy", url: `${DOCS}/iam/docs/deny-overview` },
      { label: "Deny policy 支援的權限", url: `${DOCS}/iam/docs/deny-permissions-support` },
    ],
  },
  {
    id: "12",
    chapter: 4,
    title: "免費珍奶券",
    concept: "Principal Access Boundary",
    now: NOW,
    ticket: {
      from: "Sofia，資安負責人",
      body: [
        "Mia 收到一封「免費珍奶券」釣魚信，連到一個陌生 bucket。對方早就把權限開給她，所以她一點就打得開。",
        "那個 bucket 不是我們的，我們撕不掉上面的標籤。怎麼讓自己人只能碰自己家的資源？",
      ],
    },
    lesson: [
      "Allow 和 deny 都貼在資源這一側。別人家的資源，你管不到。",
      "**Principal Access Boundary**（PAB）改從主體這一側限制：這群人最多只能存取哪些資源。",
      "PAB 只會縮小範圍，不會給予任何權限。在範圍內，還是需要 allow 標籤。",
    ],
    resources: [
      "org",
      "prod",
      "p-prod",
      "receipts",
      "nonprod",
      "p-dev",
      "dev-uploads",
      "ext-org",
      "ext-project",
      "coupons",
    ],
    principals: ["mia", "leo", "sa-order"],
    roles: ["roles/storage.objectViewer", "roles/storage.objectUser"],
    features: ["pab"],
    pabOptions: { principalSet: ["org-members"], eligible: ["org", "prod", "nonprod", "p-prod"] },
    initial: policy([
      bind("mia", "roles/storage.objectViewer", "receipts"),
      bind("leo", "roles/storage.objectUser", "dev-uploads"),
      bind("sa-order", "roles/storage.objectCreator", "receipts", { locked: "點單服務需要" }),
      bind("mia", "roles/storage.objectViewer", "coupons", { locked: "別人的政策" }),
    ]),
    solution: policy(
      [
        bind("mia", "roles/storage.objectViewer", "receipts"),
        bind("leo", "roles/storage.objectUser", "dev-uploads"),
        bind("sa-order", "roles/storage.objectCreator", "receipts"),
        bind("mia", "roles/storage.objectViewer", "coupons"),
      ],
      { pabs: [{ id: "p-solution", principalSet: "org-members", eligible: "org" }] },
    ),
    checks: [
      cannot("phish", "mia", "Mia 打開釣魚 bucket 裡的檔案", [need("storage.objects.get", "coupons")]),
      can("receipts", "mia", "Mia 打開顧客收據", [need("storage.objects.get", "receipts")]),
      can("dev", "leo", "Leo 上傳開發站測試檔案", [need("storage.objects.create", "dev-uploads")]),
      can("sa", "sa-order", "order-api 寫入新收據", [need("storage.objects.create", "receipts")]),
    ],
    hints: [
      "撕標籤和 deny 在這裡都派不上用場。新增一條存取邊界。",
      "範圍只選 production 的話，Leo 的開發站會被擋掉。選整個茶脈組織。",
    ],
    takeaways: [
      "PAB 限制主體能碰的範圍，可以防止釣魚資源與資料外流。",
      "PAB 本身不授權。完整順序是 PAB、deny、allow，三關都過才放行。",
      "多條 PAB 的範圍會取聯集。每個 enforcement version 能擋的權限不同，上線前要先確認。",
      "Google 也推出了把 allow 和 deny 寫在同一份的 Unified Access Policies，目前是預先發布版。",
    ],
    docs: [
      {
        label: "Principal Access Boundary",
        url: `${DOCS}/iam/docs/principal-access-boundary-policies`,
      },
      { label: "IAM 政策類型", url: `${DOCS}/iam/docs/policy-types` },
    ],
  },
  {
    id: "13",
    chapter: 5,
    title: "雙十二前夕大健檢",
    concept: "綜合運用",
    now: NOW,
    ticket: {
      from: "Sofia，資安負責人",
      body: [
        "雙十二流量會是平常的十倍，外部稽核也在這週進場。我掃了一遍正式環境，前任留下的東西比想像中多。",
        "清單都在下面。今晚把它全部清乾淨，茶脈的 IAM 就交給你了。",
      ],
    },
    lesson: [
      "這一關沒有新觀念，只有一份真實會遇到的混亂政策。",
      "建議順序：先撕掉過寬的標籤，再補上剛好的授權，最後加上護欄。",
      "可以隨時送出驗證，看看還剩哪些沒過。",
    ],
    resources: [
      "org",
      "prod",
      "p-prod",
      "order-api",
      "receipts",
      "menu",
      "payment-key",
      "sales",
      "nonprod",
      "p-dev",
      "sa-dev",
    ],
    principals: [
      "mia",
      "noah",
      "kai",
      "max",
      "ivy",
      "leo",
      "g-analysts",
      "sa-default",
      "sa-order",
    ],
    roles: [
      "roles/editor",
      "roles/viewer",
      "roles/storage.objectViewer",
      "roles/storage.objectCreator",
      "roles/storage.objectUser",
      "roles/secretmanager.viewer",
      "roles/secretmanager.secretAccessor",
      "roles/bigquery.dataViewer",
      "roles/bigquery.jobUser",
    ],
    features: ["condition", "deny"],
    settings: [RUNTIME_SETTING],
    conditionOptions: AUDIT_OPTIONS,
    denyOptions: {
      denied: ["g-engineers", "everyone"],
      exception: ["g-security"],
      permission: ["iam.serviceAccountKeys.create", "iam.serviceAccounts.actAs"],
      attachedTo: ["org", "prod", "p-prod"],
    },
    samples: {
      times: ["2027-01-15T10:00:00+08:00", "2027-02-10T10:00:00+08:00"],
      objects: { receipts: ["2026-Q3/0915.pdf", "2026-Q4/1212.pdf"] },
    },
    initial: policy(
      [
        bind("max", "roles/storage.objectViewer", "org"),
        bind("mia", "roles/editor", "p-prod"),
        bind("sa-default", "roles/editor", "p-prod"),
        bind("kai", "roles/bigquery.jobUser", "p-prod"),
        bind("kai", "roles/bigquery.dataViewer", "sales"),
        bind("ivy", "roles/storage.objectViewer", "receipts"),
        bind("leo", "roles/owner", "p-dev", { locked: "開發站負責人" }),
      ],
      { settings: { runtime: "sa-default" } },
    ),
    solution: policy(
      [
        bind("max", "roles/storage.objectViewer", "menu"),
        bind("mia", "roles/storage.objectViewer", "receipts"),
        bind("g-analysts", "roles/bigquery.jobUser", "p-prod"),
        bind("g-analysts", "roles/bigquery.dataViewer", "sales"),
        bind("ivy", "roles/storage.objectViewer", "receipts", { condition: AUDIT_CONDITION }),
        bind("sa-order", "roles/secretmanager.secretAccessor", "payment-key"),
        bind("sa-order", "roles/storage.objectCreator", "receipts"),
        bind("leo", "roles/owner", "p-dev"),
      ],
      {
        settings: { runtime: "sa-order" },
        denies: [
          {
            id: "d-final",
            denied: "everyone",
            exception: "g-security",
            permission: "iam.serviceAccountKeys.create",
            attachedTo: "org",
          },
        ],
      },
    ),
    checks: [
      can("mia", "mia", "Mia 打開顧客收據", [
        need("storage.objects.get", "receipts", { object: "2026-Q3/0915.pdf" }),
      ]),
      cannot("mia-run", "mia", "Mia 修改 order-api", [need("run.services.update", "order-api")]),
      can("secret", { setting: "runtime" }, "order-api 讀取金流金鑰內容", [
        need("secretmanager.versions.access", "payment-key"),
      ]),
      can("write", { setting: "runtime" }, "order-api 寫入新收據", [
        need("storage.objects.create", "receipts", { object: "2026-Q4/1212.pdf" }),
      ]),
      cannot("default", "sa-default", "共用預設帳號的程式刪除收據", [
        need("storage.objects.delete", "receipts", { object: "2026-Q4/1212.pdf" }),
      ]),
      can("noah", "noah", "Noah 查詢銷售資料", [
        need("bigquery.jobs.create", "p-prod"),
        need("bigquery.tables.getData", "sales"),
      ]),
      cannot("kai", "kai", "Kai 讀取銷售資料", [need("bigquery.tables.getData", "sales")]),
      can("max", "max", "Max 打開菜單圖", [need("storage.objects.get", "menu")]),
      cannot("max-receipts", "max", "Max 打開顧客收據", [
        need("storage.objects.get", "receipts", { object: "2026-Q4/1212.pdf" }),
      ]),
      can(
        "ivy",
        "ivy",
        "1 月 15 日，Ivy 打開第四季收據",
        [need("storage.objects.get", "receipts", { object: "2026-Q4/1212.pdf" })],
        { time: "2027-01-15T10:00:00+08:00" },
      ),
      cannot(
        "ivy-q3",
        "ivy",
        "1 月 15 日，Ivy 打開第三季收據",
        [need("storage.objects.get", "receipts", { object: "2026-Q3/0915.pdf" })],
        { time: "2027-01-15T10:00:00+08:00" },
      ),
      cannot(
        "ivy-after",
        "ivy",
        "2 月 10 日，Ivy 再次打開第四季收據",
        [need("storage.objects.get", "receipts", { object: "2026-Q4/1212.pdf" })],
        { time: "2027-02-10T10:00:00+08:00" },
      ),
      cannot("leo", "leo", "Leo（開發站 Owner）建立金鑰", [need("iam.serviceAccountKeys.create", "sa-dev")]),
    ],
    hints: [
      "先撕掉六張舊標籤，並把 order-api 換成專用帳號，再逐項補回需要的權限。",
      "Mia、Max、Ivy 各一張 Object Viewer，貼在不同位置，Ivy 那張要加條件。分析師群組兩張，order-api 專用帳號兩張。",
      "最後加一條 deny rule：所有主體都不能建立金鑰，附加在組織，例外是 security 群組。",
    ],
    takeaways: [
      "最小權限不是一次做到，而是持續清理：基本角色、個人授權、預設帳號、過期外包。",
      "Allow 決定能做什麼，deny 與 PAB 決定絕對不能做什麼。",
      "真實環境可以搭配 IAM Recommender 找出用不到的權限，再用 Cloud Audit Logs 追查誰改了政策。",
    ],
    docs: [
      { label: "IAM 政策類型", url: `${DOCS}/iam/docs/policy-types` },
      { label: "Cloud Audit Logs", url: `${DOCS}/logging/docs/audit` },
    ],
  },
];

export function getLevel(id: string): Level | undefined {
  return LEVELS.find((level) => level.id === id);
}

export function nextLevel(id: string): Level | undefined {
  return LEVELS[LEVELS.findIndex((level) => level.id === id) + 1];
}
