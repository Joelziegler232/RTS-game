export function ProgressBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-4 overflow-hidden rounded border border-[#76532f] bg-wood-dark"
    >
      <div className="h-full bg-gold transition-[width] duration-200" style={{ width: `${percent}%` }} />
    </div>
  );
}
