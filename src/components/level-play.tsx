"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getLevel } from "@/data/levels";
import { runLevel, scoreLevel, type CheckResult, type Score } from "@/lib/iam/level";
import type { PolicyState } from "@/lib/iam/types";
import { markPlayed, recordStars } from "@/lib/progress";
import { CheckList } from "./check-list";
import { DenyPanel, PabPanel } from "./guardrails";
import { ResourceTree } from "./resource-tree";
import { ResultPanel } from "./result-panel";
import { RichText } from "./rich-text";

export function LevelPlay({ levelId }: { levelId: string }) {
  const level = getLevel(levelId)!;
  const [state, setState] = useState<PolicyState>(level.initial);
  const [results, setResults] = useState<CheckResult[]>();
  const [stale, setStale] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [score, setScore] = useState<Score>();
  // 重來時換 key，清掉各面板裡填到一半的表單
  const [round, setRound] = useState(0);

  useEffect(markPlayed, []);

  function update(patch: Partial<PolicyState>) {
    setState((current) => ({ ...current, ...patch }));
    setStale(true);
    setScore(undefined);
  }

  function verify() {
    const next = runLevel(level, state);
    const count = attempts + 1;
    setResults(next);
    setStale(false);
    setAttempts(count);
    if (next.every((result) => result.passed)) {
      const earned = scoreLevel(level, state, { attempts: count, hintsUsed });
      setScore(earned);
      recordStars(level.id, earned.stars);
    }
  }

  function resetPolicy() {
    setState(level.initial);
    setResults(undefined);
    setStale(false);
    setScore(undefined);
    setRound((n) => n + 1);
  }

  function replay() {
    resetPolicy();
    setAttempts(0);
    setHintsUsed(0);
  }

  const passed = results?.filter((result) => result.passed).length ?? 0;

  return (
    <>
      <div className="mb-5">
        <Link href="/" className="text-sm font-bold text-taro underline underline-offset-4">
          回關卡地圖
        </Link>
        <h1 className="mt-1 text-3xl font-black">
          第 {level.id} 關：{level.title}
        </h1>
        <p className="text-ink-soft">{level.concept}</p>
      </div>

      {score && <ResultPanel level={level} score={score} state={state} onReplay={replay} />}

      <div className="grid items-start gap-5 lg:grid-cols-[380px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="space-y-5 lg:col-start-1">
          <section className="cup-label p-4 font-sans" aria-label="工單">
            <p className="font-mono text-xs text-ink-soft">工單，來自 {level.ticket.from}</p>
            <div className="mt-2 space-y-2">
              {level.ticket.body.map((text) => (
                <p key={text}>
                  <RichText text={text} />
                </p>
              ))}
            </div>
          </section>
          <details open className="panel p-4">
            <summary className="font-black">這一關的觀念</summary>
            <div className="mt-2 space-y-2 text-sm">
              {level.lesson.map((text) => (
                <p key={text}>
                  <RichText text={text} />
                </p>
              ))}
            </div>
          </details>
        </div>

        <div key={round} className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-black">資源與標籤</h2>
            <button type="button" className="btn-quiet" onClick={resetPolicy}>
              還原政策
            </button>
          </div>

          {level.settings && (
            <section className="panel p-4" aria-label="執行環境設定">
              <h3 className="font-black">執行環境設定</h3>
              {level.settings.map((setting) => (
                <label key={setting.key} className="mt-2 block text-sm font-bold">
                  {setting.label}
                  <span className="block font-normal text-ink-soft">{setting.help}</span>
                  <select
                    className="field mt-1 font-normal"
                    value={state.settings[setting.key]}
                    onChange={(event) =>
                      update({ settings: { ...state.settings, [setting.key]: event.target.value } })
                    }
                  >
                    {setting.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </section>
          )}

          {level.customOptions && (
            <fieldset className="panel p-4">
              <legend className="sr-only">自訂角色 receiptEraser 的權限</legend>
              <h3 className="font-black">自訂角色 receiptEraser</h3>
              <p className="text-sm text-ink-soft">勾選要包含的權限，再到下方貼標籤時選用這個角色。</p>
              <div className="mt-2 grid gap-x-4 sm:grid-cols-2">
                {level.customOptions.map((permission) => (
                  <label key={permission} className="flex min-h-9 items-center gap-2 font-mono text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-taro"
                      checked={state.customPermissions.includes(permission)}
                      onChange={(event) =>
                        update({
                          customPermissions: event.target.checked
                            ? [...state.customPermissions, permission]
                            : state.customPermissions.filter((p) => p !== permission),
                        })
                      }
                    />
                    {permission}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {level.pabOptions && (
            <PabPanel options={level.pabOptions} state={state} onChange={(pabs) => update({ pabs })} />
          )}
          {level.denyOptions && (
            <DenyPanel options={level.denyOptions} state={state} onChange={(denies) => update({ denies })} />
          )}

          <ResourceTree
            level={level}
            state={state}
            onAdd={(binding) =>
              update({ bindings: [...state.bindings, { ...binding, id: crypto.randomUUID() }] })
            }
            onRemove={(id) => update({ bindings: state.bindings.filter((b) => b.id !== id) })}
          />
        </div>

        <section className="panel p-4 lg:col-start-1" aria-labelledby="checks-title">
          <h2 id="checks-title" className="text-xl font-black">
            驗收項目
          </h2>
          <p className="mb-3 text-sm text-ink-soft" role="status">
            {!results
              ? "改好標籤後送出驗證，系統會逐項模擬。"
              : stale
                ? "政策改過了，請重新驗證。"
                : `通過 ${passed} / ${results.length} 項。`}
          </p>
          <CheckList key={attempts} checks={level.checks} results={results} stale={stale && results !== undefined} />
          <button type="button" className="btn-primary mt-4 w-full text-base" onClick={verify}>
            送出驗證
          </button>

          <div className="mt-4 border-t border-line pt-3 text-sm">
            {level.hints.slice(0, hintsUsed).map((hint) => (
              <p key={hint} className="mb-2 rounded-md bg-mango/25 px-3 py-2">
                {hint}
              </p>
            ))}
            {hintsUsed < level.hints.length && (
              <button
                type="button"
                className="font-bold text-taro underline underline-offset-4"
                onClick={() => setHintsUsed((n) => n + 1)}
              >
                {hintsUsed === 0 ? "看提示（這次就拿不到第三顆星）" : "再看一個提示"}
              </button>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
