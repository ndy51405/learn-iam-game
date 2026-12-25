/** 支援關卡文案用到的 **粗體** 與 `程式碼`。 */
export function RichText({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`")) {
      return (
        <code key={index} className="rounded bg-counter px-1 font-mono text-[0.9em] wrap-anywhere">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
