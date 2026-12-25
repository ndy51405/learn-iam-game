import { CUSTOM_ROLE_ID } from "@/data/roles";
import { getPrincipal } from "@/data/world";
import type { Binding, Condition } from "@/lib/iam/types";

export function describeCondition(condition: Condition): string[] {
  const lines: string[] = [];
  // 期限都設在台北時間午夜，直接取日期部分即可。
  if (condition.before) lines.push(`${condition.before.slice(0, 10)} 前`);
  if (condition.prefix) lines.push(`路徑 ${condition.prefix}*`);
  return lines;
}

export function CupLabel({ binding, onRemove }: { binding: Binding; onRemove: () => void }) {
  const principal = getPrincipal(binding.principal);
  const role = binding.role === CUSTOM_ROLE_ID ? "receiptEraser（自訂）" : binding.role;
  return (
    <div className="cup-label animate-stick flex max-w-full items-stretch text-sm">
      <div className="min-w-0 px-3 py-2">
        <p className="font-bold">{principal.name}</p>
        <p className="text-xs wrap-anywhere">{role}</p>
        {binding.condition &&
          describeCondition(binding.condition).map((line) => (
            <p key={line} className="text-xs text-taro">
              條件：{line}
            </p>
          ))}
        {binding.locked && <p className="text-xs text-ink-soft">固定：{binding.locked}</p>}
      </div>
      {!binding.locked && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`撕掉 ${principal.name} 的 ${role}`}
          className="shrink-0 border-l border-dashed border-line px-3 font-sans text-xs font-bold text-roselle hover:bg-roselle-soft"
        >
          撕掉
        </button>
      )}
    </div>
  );
}
