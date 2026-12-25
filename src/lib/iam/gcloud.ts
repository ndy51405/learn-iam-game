import { CUSTOM_ROLE_ID } from "@/data/roles";
import { getPrincipal, getResource, projectOf } from "@/data/world";
import type { Binding, Condition, DenyRule, PabPolicy, PolicyState } from "./types";

const ORG_ID = "739100284455";
const REGION = "asia-east1";
const SERVICE_DOMAINS: Record<string, string> = {
  iam: "iam.googleapis.com",
  run: "run.googleapis.com",
};

export function conditionExpression(condition: Condition): string {
  const parts: string[] = [];
  if (condition.before) parts.push(`request.time < timestamp('${condition.before}')`);
  if (condition.prefix) {
    parts.push(
      `resource.name.startsWith('projects/_/buckets/teapulse-receipts/objects/${condition.prefix}')`,
    );
  }
  return parts.join(" && ");
}

function serviceAccountEmail(resourceId: string): string {
  return `${getResource(resourceId).name}${projectOf(resourceId)}.iam.gserviceaccount.com`;
}

function bindingCommand(binding: Binding): string {
  const resource = getResource(binding.resource);
  const { member } = getPrincipal(binding.principal);

  if (resource.type === "dataset") {
    const [kind, ...rest] = member.split(":");
    return [
      "-- 在 BigQuery 執行",
      `GRANT \`${binding.role}\``,
      `ON SCHEMA \`${projectOf(resource.id)}.${resource.name}\``,
      `TO "${kind}:${rest.join(":")}";`,
    ].join("\n");
  }

  const target: Record<Exclude<typeof resource.type, "dataset">, string> = {
    org: `gcloud organizations add-iam-policy-binding ${ORG_ID}`,
    folder: `gcloud resource-manager folders add-iam-policy-binding ${resource.name.toUpperCase()}_FOLDER_ID`,
    project: `gcloud projects add-iam-policy-binding ${resource.name}`,
    bucket: `gcloud storage buckets add-iam-policy-binding gs://${resource.name}`,
    run: `gcloud run services add-iam-policy-binding ${resource.name} --region=${REGION}`,
    secret: `gcloud secrets add-iam-policy-binding ${resource.name}`,
    sa: `gcloud iam service-accounts add-iam-policy-binding ${serviceAccountEmail(resource.id)}`,
    repo: `gcloud artifacts repositories add-iam-policy-binding ${resource.name} --location=${REGION}`,
  };
  const lines = [target[resource.type], `  --member="${member}"`, `  --role="${binding.role}"`];
  if (binding.condition) {
    lines.push(`  --condition="title=limited-access,expression=${conditionExpression(binding.condition)}"`);
  }
  return lines.join(" \\\n");
}

function attachment(resourceId: string): string {
  const resource = getResource(resourceId);
  if (resource.type === "org") return `organizations/${ORG_ID}`;
  if (resource.type === "folder") return `folders/${resource.name.toUpperCase()}_FOLDER_ID`;
  return `projects/${resource.name}`;
}

/** Deny policy 的群組要寫成 principalSet://goog/group/…，權限要加上服務網域。 */
function denyPrincipal(principalId: string): string {
  const { member } = getPrincipal(principalId);
  return member.startsWith("group:") ? `principalSet://goog/group/${member.slice(6)}` : member;
}

function denyPermission(permission: string): string {
  const [service, ...rest] = permission.split(".");
  return `${SERVICE_DOMAINS[service] ?? `${service}.googleapis.com`}/${rest.join(".")}`;
}

function denyCommand(rule: DenyRule): string {
  const file = {
    displayName: "TeaPulse guardrail",
    rules: [
      {
        denyRule: {
          deniedPrincipals: [denyPrincipal(rule.denied)],
          ...(rule.exception && { exceptionPrincipals: [denyPrincipal(rule.exception)] }),
          deniedPermissions: [denyPermission(rule.permission)],
        },
      },
    ],
  };
  return [
    "# deny.json",
    JSON.stringify(file, null, 2),
    "",
    "gcloud iam policies create teapulse-guardrail \\",
    `  --attachment-point="cloudresourcemanager.googleapis.com/${attachment(rule.attachedTo)}" \\`,
    "  --kind=denypolicies \\",
    "  --policy-file=deny.json",
  ].join("\n");
}

function pabRules(pab: PabPolicy): string {
  const details = {
    rules: [
      {
        description: "TeaPulse boundary",
        resources: [`//cloudresourcemanager.googleapis.com/${attachment(pab.eligible)}`],
        effect: "ALLOW",
      },
    ],
  };
  return [
    "# Principal Access Boundary 的規則內容（details）",
    JSON.stringify(details, null, 2),
    `# 再建立 policy binding，把它綁到主體集合：`,
    `# ${getPrincipal(pab.principalSet).member}`,
  ].join("\n");
}

/** 把目前的政策翻成真實環境會用到的指令，跳過劇情內建的部分。 */
export function toCommands(state: PolicyState): string {
  const own = state.bindings.filter((binding) => !binding.locked);
  const blocks: string[] = [];
  if (own.some((binding) => binding.role === CUSTOM_ROLE_ID)) {
    blocks.push(
      [
        "gcloud iam roles create receiptEraser --project=teapulse-prod",
        `  --title="Receipt Eraser"`,
        `  --permissions=${state.customPermissions.join(",")}`,
      ].join(" \\\n"),
    );
  }
  blocks.push(...own.map(bindingCommand), ...state.denies.map(denyCommand), ...state.pabs.map(pabRules));
  return blocks.join("\n\n");
}
