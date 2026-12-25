import { describe, expect, it } from "vitest";
import { LEVELS, type Level } from "@/data/levels";
import { CUSTOM_ROLE_ID, getRole } from "@/data/roles";
import { getPrincipal, getResource } from "@/data/world";
import { runLevel, scoreLevel } from "@/lib/iam/level";
import type { PolicyState } from "@/lib/iam/types";

const failed = (level: Level, state: PolicyState) =>
  runLevel(level, state)
    .filter((result) => !result.passed)
    .map((result) => result.check.id);

const level = (id: string) => LEVELS.find((l) => l.id === id)!;

/** 從參考解出發，改掉一處，模擬常見錯誤。 */
function variant(id: string, change: (state: PolicyState) => void): string[] {
  const state = structuredClone(level(id).solution);
  change(state);
  return failed(level(id), state);
}
const edit = (s: PolicyState, principal: string, patch: object, role?: string) => {
  const target = s.bindings.find((b) => b.principal === principal && (!role || b.role === role));
  if (!target) throw new Error("binding not found");
  Object.assign(target, patch);
};
const add = (s: PolicyState, principal: string, role: string, resource: string) =>
  s.bindings.push({ id: "extra", principal, role, resource });

describe.each(LEVELS)("level $id $title", (current) => {
  it("starts broken and is solved by the reference solution", () => {
    expect(failed(current, current.initial)).not.toEqual([]);
    expect(failed(current, current.solution)).toEqual([]);
    expect(scoreLevel(current, current.solution, { attempts: 1, hintsUsed: 0 }).stars).toBe(3);
  });

  it("has a reference solution the player can actually build", () => {
    const sameBinding = (a: object, b: object) => {
      const strip = (x: object) => JSON.stringify({ ...x, id: "", locked: undefined });
      return strip(a) === strip(b);
    };
    for (const locked of current.initial.bindings.filter((b) => b.locked)) {
      expect(current.solution.bindings.some((b) => sameBinding(b, locked))).toBe(true);
    }
    for (const b of current.solution.bindings) {
      if (current.initial.bindings.some((i) => sameBinding(i, b))) continue;
      expect(current.principals).toContain(b.principal);
      expect(current.roles).toContain(b.role);
      expect(current.resources).toContain(b.resource);
      const resource = getResource(b.resource);
      expect(resource.external || resource.planned).toBeFalsy();
      expect(getRole(b.role).grantableOn).toContain(resource.type);
      if (b.condition) {
        const options = current.conditionOptions!;
        expect(options.before.map((o) => o.value)).toContain(b.condition.before);
        expect(options.prefix).toContain(b.condition.prefix);
      }
    }
    for (const d of current.solution.denies) {
      const options = current.denyOptions!;
      expect(options.denied).toContain(d.denied);
      expect(options.exception).toContain(d.exception);
      expect(options.permission).toContain(d.permission);
      expect(options.attachedTo).toContain(d.attachedTo);
    }
    for (const p of current.solution.pabs) {
      expect(current.pabOptions!.principalSet).toContain(p.principalSet);
      expect(current.pabOptions!.eligible).toContain(p.eligible);
    }
    for (const permission of current.solution.customPermissions) {
      expect(current.customOptions).toContain(permission);
    }
  });

  it("only references things that exist and are visible", () => {
    current.principals.forEach(getPrincipal);
    current.roles.filter((r) => r !== CUSTOM_ROLE_ID).forEach((r) => getRole(r));
    for (const id of current.resources) {
      const { parent } = getResource(id);
      if (parent) expect(current.resources).toContain(parent);
    }
    for (const check of current.checks) {
      for (const n of check.needs) expect(current.resources).toContain(n.resource);
    }
    expect(new Set(current.checks.map((c) => c.id)).size).toBe(current.checks.length);
  });
});

describe("common mistakes are caught", () => {
  it.each<[string, string, (s: PolicyState) => void, string[]]>([
    ["1", "granted on the project", (s) => edit(s, "mia", { resource: "p-prod" }), ["payroll"]],
    ["2", "creator cannot overwrite", (s) => edit(s, "luna", { role: "roles/storage.objectCreator" }), ["replace"]],
    ["2", "admin can change access", (s) => edit(s, "luna", { role: "roles/storage.objectAdmin" }), ["acl"]],
    ["3", "forgot Kai", (s) => add(s, "kai", "roles/bigquery.dataViewer", "sales"), ["kai"]],
    ["3", "forgot job user", (s) => { s.bindings.shift(); }, ["ana", "noah"]],
    ["4", "granted on the org", (s) => edit(s, "g-sre", { resource: "org" }), ["dev"]],
    ["4", "granted per project", (s) => { edit(s, "g-sre", { resource: "p-prod" }); add(s, "g-sre", "roles/run.viewer", "p-jp"); }, ["kr"]],
    ["5", "removed only the org label", (s) => add(s, "max", "roles/viewer", "prod"), ["receipts"]],
    ["6", "used Object User", (s) => edit(s, "rita", { role: "roles/storage.objectUser" }), ["list", "create"]],
    ["7", "forgot to switch identity", (s) => { s.settings.runtime = "sa-default"; }, ["secret", "write"]],
    ["7", "left Editor behind", (s) => add(s, "sa-default", "roles/editor", "p-prod"), ["default"]],
    ["8", "actAs on the project", (s) => edit(s, "leo", { resource: "p-prod" }, "roles/iam.serviceAccountUser"), ["billing"]],
    ["9", "trusted the whole pool", (s) => edit(s, "wif-repo", { principal: "wif-pool" }), ["other"]],
    ["9", "kept the key", (s) => { s.settings.deployerKey = "active"; }, ["leak"]],
    ["10", "no expiry", (s) => edit(s, "ivy", { condition: { prefix: "2026-Q4/" } }), ["after"]],
    ["10", "no path", (s) => edit(s, "ivy", { condition: { before: "2027-02-01T00:00:00+08:00" } }), ["q3"]],
    ["11", "no exception", (s) => { s.denies[0].exception = undefined; }, ["sofia"]],
    ["11", "only engineers", (s) => { s.denies[0].denied = "g-engineers"; }, ["dana"]],
    ["12", "boundary too small", (s) => { s.pabs[0].eligible = "prod"; }, ["dev"]],
  ])("level %s: %s", (id, _name, change, expected) => {
    expect(variant(id, change)).toEqual(expected);
  });

  it("withholds the lean star when the policy passes but is too broad", () => {
    const current = level("6");
    const state = structuredClone(current.solution);
    state.customPermissions.push("storage.objects.update");
    expect(failed(current, state)).toEqual([]);
    expect(scoreLevel(current, state, { attempts: 1, hintsUsed: 0 })).toMatchObject({
      stars: 2,
      lean: false,
    });
  });
});
