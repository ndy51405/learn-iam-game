export function Stars({ count, className = "" }: { count: number; className?: string }) {
  return (
    <span role="img" aria-label={`${count} 顆星，滿分 3 顆`} className={`tracking-widest ${className}`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= count ? "" : "opacity-25"}>
          ★
        </span>
      ))}
    </span>
  );
}
