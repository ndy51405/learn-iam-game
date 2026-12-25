import type { ResourceType, Role } from "@/lib/iam/types";

const CONTAINERS: ResourceType[] = ["org", "folder", "project"];

const OBJECT_READ = ["storage.objects.get", "storage.objects.list"];
const OBJECT_USER = [
  ...OBJECT_READ,
  "storage.objects.create",
  "storage.objects.delete",
  "storage.objects.update",
];
const OBJECT_ADMIN = [...OBJECT_USER, "storage.objects.setIamPolicy"];
const RUN_READ = ["run.services.get", "run.services.list"];
const RUN_WRITE = [
  ...RUN_READ,
  "run.services.create",
  "run.services.update",
  "run.services.delete",
];
const BQ_READ = ["bigquery.tables.list", "bigquery.tables.getData"];

const EDITOR = [
  ...OBJECT_USER,
  "storage.buckets.create",
  "storage.buckets.delete",
  ...RUN_WRITE,
  ...BQ_READ,
  "bigquery.tables.updateData",
  "bigquery.jobs.create",
  "secretmanager.secrets.get",
  "iam.serviceAccounts.actAs",
  "iam.serviceAccountKeys.create",
  "artifactregistry.repositories.downloadArtifacts",
];

/**
 * 角色目錄。只收錄與關卡有關的權限，不是完整清單。
 * Cloud Storage 的基本角色存取實際上來自 bucket 的 convenience values，這裡簡化成直接包含。
 */
export const ROLES: Role[] = [
  {
    id: "roles/viewer",
    title: "Viewer（舊版基本角色）",
    hint: "能讀專案裡大多數東西",
    permissions: [
      ...OBJECT_READ,
      ...RUN_READ,
      ...BQ_READ,
      "bigquery.jobs.create",
      "secretmanager.secrets.get",
      "artifactregistry.repositories.downloadArtifacts",
    ],
    grantableOn: ["project", "folder", "org"],
    legacyBasic: true,
  },
  {
    id: "roles/editor",
    title: "Editor（舊版基本角色）",
    hint: "能改專案裡大多數東西",
    permissions: EDITOR,
    grantableOn: ["project", "folder", "org"],
    legacyBasic: true,
  },
  {
    id: "roles/owner",
    title: "Owner（舊版基本角色）",
    hint: "Editor 加上管理權限與讀取機密",
    permissions: [
      ...EDITOR,
      "storage.objects.setIamPolicy",
      "run.services.setIamPolicy",
      "secretmanager.versions.access",
      "resourcemanager.projects.setIamPolicy",
    ],
    grantableOn: ["project", "folder", "org"],
    legacyBasic: true,
  },
  {
    id: "roles/storage.objectViewer",
    title: "Storage Object Viewer",
    hint: "讀取與列出物件",
    permissions: OBJECT_READ,
    grantableOn: [...CONTAINERS, "bucket"],
  },
  {
    id: "roles/storage.objectCreator",
    title: "Storage Object Creator",
    hint: "只能新增物件，不能讀、刪或覆蓋",
    permissions: ["storage.objects.create"],
    grantableOn: [...CONTAINERS, "bucket"],
  },
  {
    id: "roles/storage.objectUser",
    title: "Storage Object User",
    hint: "讀、寫、刪物件，不能改權限",
    permissions: OBJECT_USER,
    grantableOn: [...CONTAINERS, "bucket"],
  },
  {
    id: "roles/storage.objectAdmin",
    title: "Storage Object Admin",
    hint: "物件的完整控制，包含物件的存取權",
    permissions: OBJECT_ADMIN,
    grantableOn: [...CONTAINERS, "bucket"],
  },
  {
    id: "roles/run.viewer",
    title: "Cloud Run Viewer",
    hint: "查看服務設定與狀態",
    permissions: RUN_READ,
    grantableOn: [...CONTAINERS, "run"],
  },
  {
    id: "roles/run.developer",
    title: "Cloud Run Developer",
    hint: "讀寫服務，不能改服務的 IAM 政策",
    permissions: RUN_WRITE,
    grantableOn: [...CONTAINERS, "run"],
  },
  {
    id: "roles/run.admin",
    title: "Cloud Run Admin",
    hint: "Cloud Run 的完整控制，包含 IAM 政策",
    permissions: [...RUN_WRITE, "run.services.setIamPolicy"],
    grantableOn: [...CONTAINERS, "run"],
  },
  {
    id: "roles/secretmanager.viewer",
    title: "Secret Manager Viewer",
    hint: "看得到機密的名稱，看不到內容",
    permissions: ["secretmanager.secrets.get"],
    grantableOn: [...CONTAINERS, "secret"],
  },
  {
    id: "roles/secretmanager.secretAccessor",
    title: "Secret Manager Secret Accessor",
    hint: "讀取機密內容",
    permissions: ["secretmanager.versions.access"],
    grantableOn: [...CONTAINERS, "secret"],
  },
  {
    id: "roles/bigquery.dataViewer",
    title: "BigQuery Data Viewer",
    hint: "讀取資料表，但不能執行查詢工作",
    permissions: BQ_READ,
    grantableOn: [...CONTAINERS, "dataset"],
  },
  {
    id: "roles/bigquery.dataEditor",
    title: "BigQuery Data Editor",
    hint: "讀取並修改資料表",
    permissions: [...BQ_READ, "bigquery.tables.updateData"],
    grantableOn: [...CONTAINERS, "dataset"],
  },
  {
    id: "roles/bigquery.jobUser",
    title: "BigQuery Job User",
    hint: "在專案裡執行查詢工作，不含讀資料",
    permissions: ["bigquery.jobs.create"],
    grantableOn: CONTAINERS,
  },
  {
    id: "roles/iam.serviceAccountUser",
    title: "Service Account User",
    hint: "可以把 service account 掛到資源上（actAs）",
    permissions: ["iam.serviceAccounts.actAs"],
    grantableOn: [...CONTAINERS, "sa"],
  },
  {
    id: "roles/iam.workloadIdentityUser",
    title: "Workload Identity User",
    hint: "讓外部工作負載取得 service account 的短期權杖",
    permissions: ["iam.serviceAccounts.getAccessToken"],
    grantableOn: [...CONTAINERS, "sa"],
  },
  {
    id: "roles/iam.serviceAccountKeyAdmin",
    title: "Service Account Key Admin",
    hint: "建立與刪除 service account 金鑰",
    permissions: ["iam.serviceAccountKeys.create"],
    grantableOn: [...CONTAINERS, "sa"],
  },
  {
    id: "roles/artifactregistry.reader",
    title: "Artifact Registry Reader",
    hint: "下載容器映像檔",
    permissions: ["artifactregistry.repositories.downloadArtifacts"],
    grantableOn: [...CONTAINERS, "repo"],
  },
];

/** 自訂角色的 id；實際權限存在 PolicyState.customPermissions。 */
export const CUSTOM_ROLE_ID = "projects/teapulse-prod/roles/receiptEraser";

const ROLE_MAP = new Map(ROLES.map((role) => [role.id, role]));

export function getRole(id: string, customPermissions: string[] = []): Role {
  if (id === CUSTOM_ROLE_ID) {
    return {
      id,
      title: "自訂角色 receiptEraser",
      hint: "權限由你決定",
      permissions: customPermissions,
      grantableOn: ["project", "bucket"],
    };
  }
  const role = ROLE_MAP.get(id);
  if (!role) throw new Error(`Unknown role: ${id}`);
  return role;
}

/** 權限作用在哪一種資源上，用於計算有效權限總數。 */
export function permissionTarget(permission: string): ResourceType {
  if (permission.startsWith("storage.objects.")) return "bucket";
  if (permission === "storage.buckets.create") return "project";
  if (permission.startsWith("storage.buckets.")) return "bucket";
  if (permission === "run.services.create") return "project";
  if (permission.startsWith("run.services.")) return "run";
  if (permission.startsWith("bigquery.tables.")) return "dataset";
  if (permission.startsWith("secretmanager.")) return "secret";
  if (permission.startsWith("iam.serviceAccount")) return "sa";
  if (permission.startsWith("artifactregistry.")) return "repo";
  return "project";
}

export const ALL_PERMISSIONS = [
  ...new Set(ROLES.flatMap((role) => role.permissions)),
];
