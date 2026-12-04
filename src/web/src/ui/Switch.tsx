type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Names of the two positions, when off and on are not enough. */
  off?: string;
  on?: string;
  /** In a settings row the row names the switch; the label is then for screen readers only. */
  hideLabel?: boolean;
  disabled?: boolean;
};

export function Switch({ label, checked, onChange, off, on, hideLabel, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      className="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      {off && <span className={checked ? "muted" : "switch-current"}>{off}</span>}
      <span className="switch-track">
        <span className="switch-thumb" />
      </span>
      {!hideLabel && (
        <span className={on && !checked ? "muted" : "switch-current"}>{on ?? label}</span>
      )}
    </button>
  );
}
