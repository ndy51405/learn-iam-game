import type { Check, CheckResult } from "@/lib/iam/level";
import { getPrincipal } from "@/data/world";
import type { Stage } from "@/lib/iam/types";

const STAGE_NAMES: Record<Stage, string> = {
  auth: "認證",
  pab: "存取邊界",
  deny: "Deny",
  allow: "Allow",
};

export function CheckList({
  checks,
  results,
  stale,
}: {
  checks: Check[];
  results?: CheckResult[];
  stale: boolean;
}) {
  return (
    <ul className={`space-y-2 ${stale ? "opacity-60" : ""}`}>
      {checks.map((check, index) => {
        const result = results?.[index];
        const last = result?.steps.at(-1);
        const tone = !result
          ? "border-line bg-label"
          : result.passed
            ? "border-matcha bg-matcha-soft"
            : "border-roselle bg-roselle-soft";
        return (
          <li key={check.id} data-check={check.id} className={`rounded-md border px-3 py-2 ${tone}`}>
            <p className="text-sm">
              <span
                className={`mr-2 font-bold ${check.expect === "allow" ? "text-matcha" : "text-roselle"}`}
              >
                {check.expect === "allow" ? "要能" : "不能"}
              </span>
              {check.label}
            </p>
            {result && last && (
              <details open={!result.passed} className="mt-1 text-sm">
                <summary className="font-bold">
                  {result.passed ? "通過" : "未通過"}：結果是{result.allowed ? "允許" : "拒絕"}
                </summary>
                <ol className="mt-1 space-y-1 border-t border-ink/15 pt-1">
                  {result.steps.map((step, i) => (
                    <li key={i}>
                      <p className="font-mono text-xs wrap-anywhere">
                        {getPrincipal(step.principal).name} 需要 {step.need.permission}
                      </p>
                      <p>
                        <strong>{STAGE_NAMES[step.verdict.stage]}：</strong>
                        {step.verdict.reason}
                      </p>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}
