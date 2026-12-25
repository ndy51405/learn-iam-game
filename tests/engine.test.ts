import { describe, expect, it } from "vitest";
import { evaluate } from "@/lib/iam/engine";
import type { AccessRequest, Binding, PolicyState } from "@/lib/iam/types";

const state = (partial: Partial<PolicyState>): PolicyState => ({
  bindings: [],
  denies: [],
  pabs: [],
  customPermissions: [],
  settings: {},
  ...partial,
});
const binding = (principal: string, role: string, resource: string, rest = {}): Binding => ({
  id: `${principal}-${role}-${resource}`,
  principal,
  role,
  resource,
  ...rest,
});
const request = (rest: Partial<AccessRequest>): AccessRequest => ({
  principal: "mia",
  permission: "storage.objects.get",
  resource: "receipts",
  time: "2026-12-07T10:00:00+08:00",
  ...rest,
});
const VIEWER = "roles/storage.objectViewer";

describe("evaluate", () => {
  it("denies by default", () => {
    expect(evaluate(state({}), request({}))).toMatchObject({ allowed: false, stage: "allow" });
  });

  it("inherits allow bindings downwards but never sideways or upwards", () => {
    const s = state({ bindings: [binding("mia", VIEWER, "prod")] });
    expect(evaluate(s, request({})).allowed).toBe(true);
    expect(evaluate(s, request({ resource: "dev-uploads" })).allowed).toBe(false);
    const bucketOnly = state({ bindings: [binding("mia", VIEWER, "receipts")] });
    expect(evaluate(bucketOnly, request({ resource: "menu" })).allowed).toBe(false);
  });

  it("expands group membership", () => {
    const s = state({ bindings: [binding("g-sre", "roles/run.viewer", "prod")] });
    const get = { permission: "run.services.get", resource: "order-api" };
    expect(evaluate(s, request({ principal: "sam", ...get })).allowed).toBe(true);
    expect(evaluate(s, request({ principal: "leo", ...get })).allowed).toBe(false);
  });

  it("treats the expiry time as exclusive and requires both conditions", () => {
    const condition = { before: "2027-02-01T00:00:00+08:00", prefix: "2026-Q4/" };
    const s = state({ bindings: [binding("ivy", VIEWER, "receipts", { condition })] });
    const at = (time: string, object?: string) =>
      evaluate(s, request({ principal: "ivy", time, object })).allowed;
    expect(at("2027-01-31T23:59:59+08:00", "2026-Q4/a.pdf")).toBe(true);
    expect(at("2027-02-01T00:00:00+08:00", "2026-Q4/a.pdf")).toBe(false);
    expect(at("2027-01-01T00:00:00+08:00", "2026-Q3/a.pdf")).toBe(false);
    // 列出 bucket 時沒有物件路徑
    expect(at("2027-01-01T00:00:00+08:00")).toBe(false);
  });

  it("lets deny win over allow, except for exception principals", () => {
    const s = state({
      bindings: [binding("leo", "roles/owner", "p-dev"), binding("sofia", "roles/owner", "p-dev")],
      denies: [
        {
          id: "d",
          denied: "everyone",
          exception: "g-security",
          permission: "iam.serviceAccountKeys.create",
          attachedTo: "org",
        },
      ],
    });
    const key = { permission: "iam.serviceAccountKeys.create", resource: "sa-dev" };
    expect(evaluate(s, request({ principal: "leo", ...key }))).toMatchObject({
      allowed: false,
      stage: "deny",
    });
    expect(evaluate(s, request({ principal: "sofia", ...key })).allowed).toBe(true);
  });

  it("checks PAB first, unions several PABs, and never grants through PAB", () => {
    const pab = (eligible: string) => ({ id: eligible, principalSet: "org-members", eligible });
    const bindings = [binding("mia", VIEWER, "coupons"), binding("mia", VIEWER, "dev-uploads")];
    const orgOnly = state({ bindings, pabs: [pab("org")] });
    expect(evaluate(orgOnly, request({ resource: "coupons" }))).toMatchObject({
      allowed: false,
      stage: "pab",
    });
    expect(evaluate(orgOnly, request({ resource: "receipts" }))).toMatchObject({
      allowed: false,
      stage: "allow",
    });
    const dev = { resource: "dev-uploads" };
    expect(evaluate(state({ bindings, pabs: [pab("prod")] }), request(dev)).allowed).toBe(false);
    expect(
      evaluate(state({ bindings, pabs: [pab("prod"), pab("nonprod")] }), request(dev)).allowed,
    ).toBe(true);
  });

  it("does not apply an organization PAB to outside identities", () => {
    const s = state({
      bindings: [binding("max", VIEWER, "coupons")],
      pabs: [{ id: "p", principalSet: "org-members", eligible: "org" }],
    });
    expect(evaluate(s, request({ principal: "max", resource: "coupons" })).allowed).toBe(true);
  });
});
