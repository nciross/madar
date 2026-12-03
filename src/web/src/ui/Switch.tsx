type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Names of the two positions, when off and on are not enough. */
  off?: string;
  on?: string;
};

export function Switch({ label, checked, onChange, off, on }: Props) {
  return (
    <button
      type="button"
      role="switch"
      className="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      {off && <span className={checked ? "muted" : "switch-current"}>{off}</span>}
      <span className="switch-track">
        <span className="switch-thumb" />
      </span>
      <span className={on && !checked ? "muted" : "switch-current"}>{on ?? label}</span>
    </button>
  );
}
