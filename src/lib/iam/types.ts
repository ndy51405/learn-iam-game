export type ResourceType =
  | "org"
  | "folder"
  | "project"
  | "bucket"
  | "run"
  | "secret"
  | "dataset"
  | "sa"
  | "repo";

export interface Resource {
  id: string;
  type: ResourceType;
  /** 顯示名稱，同時用於產生 gcloud 指令。 */
  name: string;
  note?: string;
  parent?: string;
  /** 不屬於茶脈組織，玩家無法編輯它的政策。 */
  external?: boolean;
  /** 尚未建立，只用來驗證繼承，不能貼標籤。 */
  planned?: boolean;
}

export type PrincipalKind = "user" | "group" | "sa" | "federated" | "set";

export interface Principal {
  id: string;
  kind: PrincipalKind;
  /** 顯示名稱 */
  name: string;
  /** 角色說明 */
  title: string;
  /** IAM policy 中的 member 字串 */
  member: string;
  /** 這個主體同時屬於哪些群組或 principal set（principal id） */
  memberOf?: string[];
}

export interface Role {
  id: string;
  title: string;
  hint: string;
  permissions: string[];
  /** 可以在哪些類型的資源上授權 */
  grantableOn: ResourceType[];
  legacyBasic?: boolean;
}

export interface Condition {
  /** request.time < before（ISO 日期時間） */
  before?: string;
  /** 物件路徑前綴 */
  prefix?: string;
}

export interface Binding {
  id: string;
  principal: string;
  role: string;
  resource: string;
  condition?: Condition;
  /** 劇情需要，玩家不能移除 */
  locked?: string;
}

export interface DenyRule {
  id: string;
  denied: string;
  exception?: string;
  permission: string;
  attachedTo: string;
}

export interface PabPolicy {
  id: string;
  principalSet: string;
  eligible: string;
}

export interface PolicyState {
  bindings: Binding[];
  denies: DenyRule[];
  pabs: PabPolicy[];
  /** 自訂角色包含的權限；未使用時為空陣列 */
  customPermissions: string[];
  settings: Record<string, string>;
}

export interface AccessRequest {
  principal: string;
  permission: string;
  resource: string;
  /** bucket 內的物件路徑 */
  object?: string;
  time: string;
}

export type Stage = "auth" | "pab" | "deny" | "allow";

export interface Verdict {
  allowed: boolean;
  /** 決定結果的階段 */
  stage: Stage;
  reason: string;
  /** 促成允許的 binding */
  via?: Binding;
}
