const rows = ["first", "second", "third", "fourth"];

/** Holds the place of a list while it loads. */
export function Skeleton({ label }: { label: string }) {
  return (
    <div className="skeleton" role="status" aria-label={label}>
      {rows.map((row) => (
        <span key={row} className="skeleton-row" />
      ))}
    </div>
  );
}
