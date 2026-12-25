"use client";

import { useState } from "react";
import type { Level } from "@/data/levels";
import { getPrincipal, getResource } from "@/data/world";
import type { DenyRule, PabPolicy, PolicyState } from "@/lib/iam/types";

function Select({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <label className="min-w-0 text-sm font-bold">
      {label}
      <select className="field mt-1 font-normal" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const principalOption = (id: string) => {
  const principal = getPrincipal(id);
  return { value: id, label: `${principal.name}（${principal.title}）` };
};
const resourceOption = (id: string) => {
  const resource = getResource(id);
  return { value: id, label: `${resource.name}（${resource.note}）` };
};

function Rule({ children, onRemove, label }: { children: React.ReactNode; onRemove: () => void; label: string }) {
  return (
    <li className="cup-label animate-stick flex items-stretch text-sm">
      <div className="min-w-0 flex-1 px-3 py-2 wrap-anywhere">{children}</div>
      <button
        type="button"
        aria-label={label}
        onClick={onRemove}
        className="shrink-0 border-l border-dashed border-line px-3 font-sans text-xs font-bold text-roselle hover:bg-roselle-soft"
      >
        移除
      </button>
    </li>
  );
}

export function DenyPanel({
  options,
  state,
  onChange,
}: {
  options: NonNullable<Level["denyOptions"]>;
  state: PolicyState;
  onChange: (denies: DenyRule[]) => void;
}) {
  const [denied, setDenied] = useState("");
  const [exception, setException] = useState("");
  const [permission, setPermission] = useState("");
  const [attachedTo, setAttachedTo] = useState("");

  return (
    <section className="panel p-4" aria-labelledby="deny-title">
      <h3 id="deny-title" className="font-black">
        Deny policy
      </h3>
      <p className="text-sm text-ink-soft">比 allow 標籤先判定。符合就拒絕，除非是例外主體。</p>
      {state.denies.length > 0 && (
        <ul className="mt-3 space-y-2">
          {state.denies.map((rule) => (
            <Rule
              key={rule.id}
              label="移除這條 deny rule"
              onRemove={() => onChange(state.denies.filter((r) => r.id !== rule.id))}
            >
              <p className="font-bold">拒絕 {getPrincipal(rule.denied).name}</p>
              <p className="text-xs">{rule.permission}</p>
              <p className="text-xs">附加在 {getResource(rule.attachedTo).name}</p>
              <p className="text-xs text-taro">
                例外：{rule.exception ? getPrincipal(rule.exception).name : "無"}
              </p>
            </Rule>
          ))}
        </ul>
      )}
      <form
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          onChange([
            ...state.denies,
            { id: crypto.randomUUID(), denied, exception: exception || undefined, permission, attachedTo },
          ]);
          setDenied("");
          setException("");
          setPermission("");
          setAttachedTo("");
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="拒絕誰"
            placeholder="選擇主體"
            value={denied}
            onChange={setDenied}
            options={options.denied.map(principalOption)}
          />
          <Select
            label="例外主體"
            placeholder="沒有例外"
            value={exception}
            onChange={setException}
            options={options.exception.map(principalOption)}
          />
          <Select
            label="拒絕的權限"
            placeholder="選擇權限"
            value={permission}
            onChange={setPermission}
            options={options.permission.map((value) => ({ value, label: value }))}
          />
          <Select
            label="附加在"
            placeholder="選擇資源"
            value={attachedTo}
            onChange={setAttachedTo}
            options={options.attachedTo.map(resourceOption)}
          />
        </div>
        <button type="submit" className="btn-primary mt-3" disabled={!denied || !permission || !attachedTo}>
          新增 deny rule
        </button>
      </form>
    </section>
  );
}

export function PabPanel({
  options,
  state,
  onChange,
}: {
  options: NonNullable<Level["pabOptions"]>;
  state: PolicyState;
  onChange: (pabs: PabPolicy[]) => void;
}) {
  const [principalSet, setPrincipalSet] = useState("");
  const [eligible, setEligible] = useState("");

  return (
    <section className="panel p-4" aria-labelledby="pab-title">
      <h3 id="pab-title" className="font-black">
        Principal Access Boundary
      </h3>
      <p className="text-sm text-ink-soft">限制一群主體最多能碰到哪些資源。它不會給予任何權限。</p>
      {state.pabs.length > 0 && (
        <ul className="mt-3 space-y-2">
          {state.pabs.map((pab) => (
            <Rule
              key={pab.id}
              label="移除這條存取邊界"
              onRemove={() => onChange(state.pabs.filter((p) => p.id !== pab.id))}
            >
              <p className="font-bold">{getPrincipal(pab.principalSet).name}</p>
              <p className="text-xs">只能存取 {getResource(pab.eligible).name} 以內的資源</p>
            </Rule>
          ))}
        </ul>
      )}
      <form
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          onChange([...state.pabs, { id: crypto.randomUUID(), principalSet, eligible }]);
          setPrincipalSet("");
          setEligible("");
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="限制誰"
            placeholder="選擇主體集合"
            value={principalSet}
            onChange={setPrincipalSet}
            options={options.principalSet.map(principalOption)}
          />
          <Select
            label="只能存取"
            placeholder="選擇資源範圍"
            value={eligible}
            onChange={setEligible}
            options={options.eligible.map(resourceOption)}
          />
        </div>
        <button type="submit" className="btn-primary mt-3" disabled={!principalSet || !eligible}>
          新增存取邊界
        </button>
      </form>
    </section>
  );
}
