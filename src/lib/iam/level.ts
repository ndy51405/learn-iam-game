import { ALL_PERMISSIONS, permissionTarget } from "@/data/roles";
import { getPrincipal, getResource } from "@/data/world";
import type { Level } from "@/data/levels";
import { evaluate } from "./engine";
import type { PolicyState, Verdict } from "./types";

/** 一個動作可能需要多個權限，也可能先換成另一個身分再執行。 */
export interface Need {
  permission: string;
  resource: string;
  object?: string;
  /** 不填就用檢查本身的主體 */
  as?: string;
}

export interface Check {
  id: string;
  label: string;
  /** 固定主體，或「目前設定的執行身分」 */
  principal: string | { setting: string };
  needs: Need[];
  time?: string;
  expect: "allow" | "deny";
  /** 憑證仍有效才可能通過認證 */
  credential?: { setting: string; value: string; revoked: string };
}

export interface CheckResult {
  check: Check;
  passed: boolean;
  allowed: boolean;
  /** 每個權限的判定；遇到第一個拒絕就停下 */
  steps: { need: Need; principal: string; verdict: Verdict }[];
}

export function runCheck(level: Level, state: PolicyState, check: Check): CheckResult {
  const principal =
    typeof check.principal === "string" ? check.principal : state.settings[check.principal.setting];
  const steps: CheckResult["steps"] = [];

  if (check.credential && state.settings[check.credential.setting] !== check.credential.value) {
    steps.push({
      need: check.needs[0],
      principal,
      verdict: { allowed: false, stage: "auth", reason: check.credential.revoked },
    });
  } else {
    for (const need of check.needs) {
      const actor = need.as ?? principal;
      const verdict = evaluate(state, {
        principal: actor,
        permission: need.permission,
        resource: need.resource,
        object: need.object,
        time: check.time ?? level.now,
      });
      steps.push({ need, principal: actor, verdict });
      if (!verdict.allowed) break;
    }
  }

  const allowed = steps.every((step) => step.verdict.allowed);
  return { check, allowed, passed: allowed === (check.expect === "allow"), steps };
}

export function runLevel(level: Level, state: PolicyState): CheckResult[] {
  return level.checks.map((check) => runCheck(level, state, check));
}

/**
 * 有效權限總數：每個主體在每個資源上實際能用的權限數。
 * 有條件的關卡會同時取樣期限後的時間與其他物件路徑，因此加上條件會讓數字變小。
 */
export function exposure(level: Level, state: PolicyState): number {
  const actors = level.principals.filter((id) => {
    const { kind } = getPrincipal(id);
    return kind !== "group" && kind !== "set";
  });
  const times = [level.now, ...(level.samples?.times ?? [])];
  let total = 0;
  for (const permission of ALL_PERMISSIONS) {
    const target = permissionTarget(permission);
    const resources = level.resources.filter((id) => getResource(id).type === target);
    for (const resource of resources) {
      const objects = level.samples?.objects?.[resource] ?? [undefined];
      for (const principal of actors) {
        for (const time of times) {
          for (const object of objects) {
            if (evaluate(state, { principal, permission, resource, object, time }).allowed) total++;
          }
        }
      }
    }
  }
  return total;
}

/** 政策裡的規則數量，越少越好維護。 */
export function labelCount(state: PolicyState): number {
  return state.bindings.length + state.denies.length + state.pabs.length;
}

export interface Score {
  stars: number;
  lean: boolean;
  careful: boolean;
  exposure: number;
  parExposure: number;
  labels: number;
  parLabels: number;
}

export function scoreLevel(
  level: Level,
  state: PolicyState,
  play: { attempts: number; hintsUsed: number },
): Score {
  const current = { exposure: exposure(level, state), labels: labelCount(state) };
  const par = { exposure: exposure(level, level.solution), labels: labelCount(level.solution) };
  const lean = current.exposure <= par.exposure && current.labels <= par.labels;
  const careful = play.hintsUsed === 0 && play.attempts <= 2;
  return {
    stars: 1 + Number(lean) + Number(careful),
    lean,
    careful,
    exposure: current.exposure,
    parExposure: par.exposure,
    labels: current.labels,
    parLabels: par.labels,
  };
}
