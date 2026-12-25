"use client";

import { useState } from "react";
import type { Level } from "@/data/levels";
import { CUSTOM_ROLE_ID, getRole } from "@/data/roles";
import { getPrincipal } from "@/data/world";
import type { Binding, Condition, PolicyState, Resource } from "@/lib/iam/types";

interface Props {
  level: Level;
  state: PolicyState;
  resource: Resource;
  onAdd: (binding: Omit<Binding, "id">) => void;
  onCancel: () => void;
}

export function LabelComposer({ level, state, resource, onAdd, onCancel }: Props) {
  const [principal, setPrincipal] = useState("");
  const [roleId, setRoleId] = useState("");
  const [before, setBefore] = useState("");
  const [prefix, setPrefix] = useState("");

  const roles = level.roles
    .map((id) => getRole(id, state.customPermissions))
    .filter((role) => role.grantableOn.includes(resource.type));
  const role = roles.find((r) => r.id === roleId);
  const condition: Condition | undefined =
    before || prefix
      ? { ...(before && { before }), ...(prefix && { prefix }) }
      : undefined;

  const duplicate = state.bindings.some(
    (b) =>
      b.principal === principal &&
      b.role === roleId &&
      b.resource === resource.id &&
      b.condition?.before === condition?.before &&
      b.condition?.prefix === condition?.prefix,
  );
  const problem =
    role?.legacyBasic && condition
      ? "舊版基本角色不能加條件。"
      : roleId === CUSTOM_ROLE_ID && state.customPermissions.length === 0
        ? "先在上方的自訂角色勾選至少一個權限。"
        : duplicate
          ? "這裡已經有一張一樣的標籤。"
          : undefined;

  if (roles.length === 0) {
    return (
      <div className="mt-2 rounded-md border border-line bg-counter p-3 text-sm">
        <p>這一關沒有能直接貼在 {resource.name} 上的角色。</p>
        <button type="button" className="btn-quiet mt-2" onClick={onCancel}>
          關閉
        </button>
      </div>
    );
  }

  return (
    <form
      className="mt-2 rounded-md border border-taro bg-taro-soft p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (principal && roleId && !problem) {
          onAdd({ principal, role: roleId, resource: resource.id, condition });
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-bold">
          誰（主體）
          <select
            autoFocus
            required
            className="field mt-1 font-normal"
            value={principal}
            onChange={(event) => setPrincipal(event.target.value)}
          >
            <option value="">選擇主體</option>
            {level.principals.map((id) => {
              const p = getPrincipal(id);
              return (
                <option key={id} value={id}>
                  {p.name}（{p.title}）
                </option>
              );
            })}
          </select>
        </label>
        <label className="min-w-0 text-sm font-bold">
          做什麼（角色）
          <select
            required
            className="field mt-1 font-normal"
            value={roleId}
            onChange={(event) => setRoleId(event.target.value)}
          >
            <option value="">選擇角色</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        {level.features?.includes("condition") && level.conditionOptions && (
          <>
            <label className="min-w-0 text-sm font-bold">
              條件：期限
              <select
                className="field mt-1 font-normal"
                value={before}
                onChange={(event) => setBefore(event.target.value)}
              >
                <option value="">不限期限</option>
                {level.conditionOptions.before.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0 text-sm font-bold">
              條件：物件路徑開頭
              <select
                className="field mt-1 font-normal"
                value={prefix}
                onChange={(event) => setPrefix(event.target.value)}
              >
                <option value="">不限路徑</option>
                {level.conditionOptions.prefix.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>

      {role && (
        <div className="mt-3 text-sm">
          <p>{role.hint}</p>
          <p className="font-mono text-xs leading-6 text-ink-soft wrap-anywhere">
            {role.permissions.length > 0
              ? `包含：${role.permissions.join("、")}`
              : "目前沒有任何權限"}
          </p>
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-2 text-sm font-bold text-roselle">
          {problem}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <button type="submit" className="btn-primary" disabled={!principal || !roleId || Boolean(problem)}>
          貼上標籤
        </button>
        <button type="button" className="btn-quiet" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  );
}
