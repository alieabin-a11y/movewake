export interface AlarmToggleProps {
  checked: boolean;
  onChange: (nextChecked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function AlarmToggle({
  checked,
  onChange,
  label,
  disabled = false,
}: AlarmToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-11 min-w-14 items-center justify-center rounded-xl p-1.5 transition-opacity disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={`relative flex h-7 w-12 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? 'border-[var(--mw-emerald)] bg-[var(--mw-emerald)]'
            : 'border-[var(--mw-border-control)] bg-[var(--mw-surface-elevated)]'
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full transition-transform duration-200 ${
            checked
              ? 'translate-x-6 bg-[var(--mw-emerald-ink)]'
              : 'translate-x-0.5 bg-[var(--mw-text-secondary)]'
          }`}
        />
      </span>
    </button>
  );
}
