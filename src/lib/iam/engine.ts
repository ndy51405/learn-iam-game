import { getRole } from "@/data/roles";
import { ancestry, getPrincipal, getResource } from "@/data/world";
import type { AccessRequest, Binding, Condition, PolicyState, Verdict } from "./types";

/** 主體本身，加上它所屬的群組與 principal set。 */
export function identitiesOf(principalId: string): Set<string> {
  return new Set([principalId, "everyone", ...(getPrincipal(principalId).memberOf ?? [])]);
}

export function conditionMatches(
  condition: Condition | undefined,
  request: Pick<AccessRequest, "time" | "object">,
): boolean {
  if (!condition) return true;
  if (condition.before && Date.parse(request.time) >= Date.parse(condition.before)) return false;
  if (condition.prefix && !request.object?.startsWith(condition.prefix)) return false;
  return true;
}

function describeBinding(binding: Binding, target: string): string {
  const who = getPrincipal(binding.principal).name;
  const where = getResource(binding.resource);
  const role = binding.role.split("/").pop();
  const inherited = binding.resource === target ? "" : "，由上層繼承下來";
  return `${where.name} 上的「${who} × ${role}」標籤允許了這個動作${inherited}。`;
}

/**
 * 依 IAM 的三階段模型判定單一權限：PAB → deny → allow。
 * https://docs.cloud.google.com/iam/docs/policy-types
 */
export function evaluate(state: PolicyState, request: AccessRequest): Verdict {
  const identities = identitiesOf(request.principal);
  const chain = ancestry(request.resource).map((r) => r.id);
  const who = getPrincipal(request.principal).name;

  // 多個 PAB 的範圍取聯集；沒有適用的 PAB 就不受限制。
  const boundaries = state.pabs.filter((pab) => identities.has(pab.principalSet));
  if (boundaries.length > 0 && !boundaries.some((pab) => chain.includes(pab.eligible))) {
    return {
      allowed: false,
      stage: "pab",
      reason: `${getResource(request.resource).name} 不在 ${who} 的存取邊界內，就算有人授權也沒用。`,
    };
  }

  const denied = state.denies.find(
    (rule) =>
      rule.permission === request.permission &&
      chain.includes(rule.attachedTo) &&
      identities.has(rule.denied) &&
      !(rule.exception && identities.has(rule.exception)),
  );
  if (denied) {
    return {
      allowed: false,
      stage: "deny",
      reason: `${getResource(denied.attachedTo).name} 上的 deny rule 擋下 ${request.permission}，優先於任何 allow。`,
    };
  }

  const candidates = state.bindings.filter(
    (binding) =>
      identities.has(binding.principal) &&
      chain.includes(binding.resource) &&
      getRole(binding.role, state.customPermissions).permissions.includes(request.permission),
  );
  const match = candidates.find((binding) => conditionMatches(binding.condition, request));
  if (match) {
    return {
      allowed: true,
      stage: "allow",
      reason: describeBinding(match, request.resource),
      via: match,
    };
  }
  return {
    allowed: false,
    stage: "allow",
    reason:
      candidates.length > 0
        ? `有標籤包含 ${request.permission}，但條件不成立。`
        : `從 ${getResource(request.resource).name} 往上到組織，沒有任何標籤給 ${who} ${request.permission}。`,
  };
}
