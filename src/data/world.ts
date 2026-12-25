import type { Principal, Resource } from "@/lib/iam/types";

const PROD = "teapulse-prod";
const POOL =
  "iam.googleapis.com/projects/482913370011/locations/global/workloadIdentityPools/github";

export const RESOURCES: Resource[] = [
  { id: "org", type: "org", name: "teapulse.example", note: "組織" },
  { id: "prod", type: "folder", name: "production", parent: "org", note: "正式環境" },
  { id: "nonprod", type: "folder", name: "nonprod", parent: "org", note: "開發與測試" },
  { id: "p-prod", type: "project", name: PROD, parent: "prod", note: "台灣正式站" },
  { id: "p-jp", type: "project", name: "teapulse-prod-jp", parent: "prod", note: "日本正式站" },
  {
    id: "p-kr",
    type: "project",
    name: "teapulse-prod-kr",
    parent: "prod",
    note: "下個月才會建立",
    planned: true,
  },
  { id: "p-dev", type: "project", name: "teapulse-dev", parent: "nonprod", note: "開發站" },

  { id: "receipts", type: "bucket", name: "teapulse-receipts", parent: "p-prod", note: "顧客收據" },
  { id: "menu", type: "bucket", name: "teapulse-menu", parent: "p-prod", note: "菜單圖片" },
  { id: "payroll", type: "bucket", name: "teapulse-payroll", parent: "p-prod", note: "員工薪資" },
  { id: "order-api", type: "run", name: "order-api", parent: "p-prod", note: "點單服務" },
  { id: "payment-key", type: "secret", name: "payment-api-key", parent: "p-prod", note: "金流金鑰" },
  { id: "sales", type: "dataset", name: "sales", parent: "p-prod", note: "銷售資料集" },
  { id: "images", type: "repo", name: "images", parent: "p-prod", note: "容器映像檔" },
  { id: "sa-order", type: "sa", name: "order-api@", parent: "p-prod", note: "點單服務專用帳號" },
  { id: "sa-billing", type: "sa", name: "billing-admin@", parent: "p-prod", note: "帳務高權限帳號" },
  { id: "sa-deployer", type: "sa", name: "deployer@", parent: "p-prod", note: "自動部署帳號" },

  { id: "order-api-jp", type: "run", name: "order-api-jp", parent: "p-jp", note: "日本點單服務" },
  { id: "order-api-kr", type: "run", name: "order-api-kr", parent: "p-kr", note: "尚未建立", planned: true },
  { id: "order-api-dev", type: "run", name: "order-api-dev", parent: "p-dev", note: "測試用點單服務" },
  { id: "dev-uploads", type: "bucket", name: "teapulse-dev-uploads", parent: "p-dev", note: "測試檔案" },
  { id: "sa-dev", type: "sa", name: "dev-runner@", parent: "p-dev", note: "測試用帳號" },

  { id: "ext-org", type: "org", name: "free-boba.example", note: "來路不明的組織", external: true },
  { id: "ext-project", type: "project", name: "free-boba-promo", parent: "ext-org", external: true },
  {
    id: "coupons",
    type: "bucket",
    name: "free-boba-coupons",
    parent: "ext-project",
    note: "別人的 bucket",
    external: true,
  },
];

const user = (id: string, name: string, title: string, memberOf?: string[]): Principal => ({
  id,
  kind: "user",
  name,
  title,
  member: `user:${id}@teapulse.example`,
  memberOf: ["org-members", ...(memberOf ?? [])],
});

const serviceAccount = (id: string, email: string, title: string): Principal => ({
  id,
  kind: "sa",
  name: `${email.split("@")[0]}@`,
  title,
  member: `serviceAccount:${email}`,
  memberOf: ["org-members"],
});

export const PRINCIPALS: Principal[] = [
  user("mia", "Mia", "客服專員"),
  user("luna", "Luna", "菜單設計師"),
  user("ana", "Ana", "資料分析師", ["g-analysts"]),
  user("noah", "Noah", "下週報到的分析師", ["g-analysts"]),
  user("kai", "Kai", "已轉調行銷部"),
  user("sam", "Sam", "值班 SRE", ["g-sre"]),
  user("rita", "Rita", "個資刪除專員"),
  user("leo", "Leo", "後端工程師", ["g-engineers"]),
  user("dana", "Dana", "剛升任的技術主管"),
  user("sofia", "Sofia", "資安負責人", ["g-security"]),
  {
    id: "max",
    kind: "user",
    name: "Max",
    title: "外包攝影師",
    member: "user:max@photo-studio.example",
  },
  {
    id: "ivy",
    kind: "user",
    name: "Ivy",
    title: "外部稽核員",
    member: "user:ivy@audit-firm.example",
  },

  {
    id: "g-analysts",
    kind: "group",
    name: "data-analysts",
    title: "群組：Ana、Noah",
    member: "group:data-analysts@teapulse.example",
  },
  {
    id: "g-sre",
    kind: "group",
    name: "sre",
    title: "群組：Sam",
    member: "group:sre@teapulse.example",
  },
  {
    id: "g-engineers",
    kind: "group",
    name: "engineers",
    title: "群組：Leo",
    member: "group:engineers@teapulse.example",
  },
  {
    id: "g-security",
    kind: "group",
    name: "security",
    title: "群組：Sofia",
    member: "group:security@teapulse.example",
  },

  serviceAccount(
    "sa-default",
    "482913370011-compute@developer.gserviceaccount.com",
    "Compute Engine 預設帳號",
  ),
  serviceAccount("sa-order", `order-api@${PROD}.iam.gserviceaccount.com`, "order-api 專用帳號"),
  serviceAccount("sa-deployer", `deployer@${PROD}.iam.gserviceaccount.com`, "自動部署帳號"),

  {
    id: "gh-order",
    kind: "federated",
    name: "GitHub：order-api",
    title: "order-api repo 的工作流程",
    member: `principal://${POOL}/subject/repo:teapulse/order-api:ref:refs/heads/main`,
    memberOf: ["wif-pool", "wif-repo"],
  },
  {
    id: "gh-landing",
    kind: "federated",
    name: "GitHub：landing-page",
    title: "另一個 repo 的工作流程",
    member: `principal://${POOL}/subject/repo:teapulse/landing-page:ref:refs/heads/main`,
    memberOf: ["wif-pool"],
  },
  {
    id: "wif-pool",
    kind: "set",
    name: "整個 github pool",
    title: "pool 裡的所有身分",
    member: `principalSet://${POOL}/*`,
  },
  {
    id: "wif-repo",
    kind: "set",
    name: "只有 order-api repo",
    title: "repository_id 為 730114 的工作流程",
    member: `principalSet://${POOL}/attribute.repository_id/730114`,
  },
  {
    id: "org-members",
    kind: "set",
    name: "茶脈組織的所有主體",
    title: "員工與 service accounts",
    member: "//cloudresourcemanager.googleapis.com/organizations/739100284455",
  },
  {
    id: "everyone",
    kind: "set",
    name: "所有主體",
    title: "任何人，包含未來新增的人",
    member: "principalSet://goog/public:all",
  },
];

const RESOURCE_MAP = new Map(RESOURCES.map((r) => [r.id, r]));
const PRINCIPAL_MAP = new Map(PRINCIPALS.map((p) => [p.id, p]));

export function getResource(id: string): Resource {
  const resource = RESOURCE_MAP.get(id);
  if (!resource) throw new Error(`Unknown resource: ${id}`);
  return resource;
}

export function getPrincipal(id: string): Principal {
  const principal = PRINCIPAL_MAP.get(id);
  if (!principal) throw new Error(`Unknown principal: ${id}`);
  return principal;
}

/** 由近到遠：資源本身、上層專案、資料夾、組織。 */
export function ancestry(id: string): Resource[] {
  const chain: Resource[] = [];
  let current: Resource | undefined = getResource(id);
  while (current) {
    chain.push(current);
    current = current.parent ? getResource(current.parent) : undefined;
  }
  return chain;
}

export function projectOf(id: string): string {
  return ancestry(id).find((r) => r.type === "project")?.name ?? PROD;
}
