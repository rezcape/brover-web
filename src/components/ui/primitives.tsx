import React from "react";
import {
  CircleCheck,
  CloudSun,
  LoaderCircle,
  OctagonAlert,
  TriangleAlert,
} from "lucide-react";

/* ============================================================================
 * 1. BUTTON (Figma Node 8:117)
 * Touch target: Default 44px (mandatory on mobile), Small 36px (desktop dense areas).
 * Rule: Max 1 Primary button per screen; clear verb label.
 * ============================================================================ */
export type ButtonVariant =
  | "Primary"
  | "Secondary"
  | "Outline"
  | "Ghost"
  | "Destructive";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "Default" | "Small";
  loading?: boolean;
  loadingLabel?: string;
  leftIcon?: React.ReactNode;
  fullWidth?: boolean;
};

export function Button({
  variant = "Primary",
  size = "Default",
  loading = false,
  loadingLabel,
  leftIcon,
  fullWidth = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const heightCls =
    size === "Small"
      ? "h-11 lg:h-9 px-3.5 text-[14px]"
      : "h-11 px-4 text-[14px]";

  const variantCls: Record<ButtonVariant, string> = {
    Primary:
      "bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] active:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)]",
    Secondary:
      "bg-[var(--bg-brand-subtle)] hover:bg-[var(--bg-brand-subtle-pressed)] active:bg-[var(--bg-brand-subtle-pressed)] text-[var(--text-brand)]",
    Outline:
      "bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-[var(--text-primary)]",
    Ghost:
      "bg-transparent hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-subtle)] text-[var(--text-primary)]",
    Destructive:
      "bg-[var(--status-bahaya-btn)] hover:bg-[var(--bg-destructive-pressed)] active:bg-[var(--bg-destructive-pressed)] text-[var(--text-on-brand)]",
  };

  const isDisabled = disabled || loading;

  return (
    <button
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-semibold leading-5 transition-colors duration-200 cursor-pointer select-none focus-ring-brand disabled:opacity-40 disabled:cursor-not-allowed ${heightCls} ${variantCls[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading ? (
        <LoaderCircle
          className={size === "Small" ? "size-4 animate-spin" : "size-5 animate-spin"}
          aria-hidden="true"
        />
      ) : (
        leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>
      )}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  );
}

/* ============================================================================
 * 2. BADGE (Figma Node 8:130)
 * Non-interactive category label (e.g., cycle day "Hari ke-18", house type).
 * ============================================================================ */
export type BadgeVariant = "Default" | "Secondary" | "Outline" | "Sekam";

export function Badge({
  children,
  variant = "Default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    Default: "bg-[var(--bg-brand)] text-[var(--text-on-brand)]",
    Secondary: "bg-[var(--bg-subtle)] text-[var(--text-primary)]",
    Outline:
      "bg-transparent border border-[var(--border-strong)] text-[var(--text-primary)]",
    Sekam: "bg-[var(--bg-accent-subtle)] text-[var(--text-accent)]",
  };

  return (
    <span
      className={`inline-flex items-center px-[10px] py-[3px] rounded-[var(--radius-sm)] text-[12px] leading-4 font-medium whitespace-nowrap ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ============================================================================
 * 3. STATUS BADGE (Figma Node 8:169)
 * Strict GSM Rule: The ONLY place red-yellow-green appears.
 * ALWAYS renders Icon + Label (never color alone).
 * Triage status triad: Aman, Waspada, Bahaya (no arbitrary 0-100 health score).
 * ============================================================================ */
export type RiskStatus = "Aman" | "Waspada" | "Bahaya";

export function StatusBadge({
  status,
  label,
  className = "",
}: {
  status: RiskStatus;
  label?: string;
  className?: string;
}) {
  const config: Record<
    RiskStatus,
    { bg: string; fg: string; Icon: typeof CircleCheck }
  > = {
    Aman: {
      bg: "bg-[var(--status-aman-bg)]",
      fg: "text-[var(--status-aman-fg)]",
      Icon: CircleCheck,
    },
    Waspada: {
      bg: "bg-[var(--status-waspada-bg)]",
      fg: "text-[var(--status-waspada-fg)]",
      Icon: TriangleAlert,
    },
    Bahaya: {
      bg: "bg-[var(--status-bahaya-bg)]",
      fg: "text-[var(--status-bahaya-fg)]",
      Icon: OctagonAlert,
    },
  };

  const { bg, fg, Icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-[6px] pl-[10px] pr-[12px] py-[4px] rounded-[var(--radius-full)] text-[14px] leading-5 font-semibold whitespace-nowrap ${bg} ${fg} ${className}`}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span>{label ?? status}</span>
    </span>
  );
}

/* ============================================================================
 * 4. INPUT (Figma Node 8:194)
 * Rule: Label always visible above field (never placeholder-only).
 * Actionable error/helper message directly underneath.
 * ============================================================================ */
export type InputFieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  helperText?: string;
  errorText?: string;
  rightIcon?: React.ReactNode;
};

export function InputField({
  label,
  helperText,
  errorText,
  rightIcon,
  id,
  disabled,
  className = "",
  ...props
}: InputFieldProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const hasError = Boolean(errorText);

  return (
    <div
      className={`flex flex-col gap-[6px] w-full ${disabled ? "opacity-60" : ""} ${className}`}
    >
      <label
        htmlFor={inputId}
        className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]"
      >
        {label}
      </label>
      <div className="relative flex items-center w-full">
        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={hasError}
          className={`w-full h-12 px-3 ${rightIcon ? "pr-10" : ""} rounded-[var(--radius-sm)] text-[16px] leading-6 text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] transition-colors focus:outline-none ${
            disabled
              ? "bg-[var(--bg-subtle)] border border-[var(--border-input)] text-[var(--text-disabled)]"
              : hasError
                ? "bg-[var(--bg-surface)] border-2 border-[var(--status-bahaya-solid)]"
                : "bg-[var(--bg-surface)] border border-[var(--border-input)] focus:border-2 focus:border-[var(--ring)]"
          }`}
          {...props}
        />
        {rightIcon && (
          <span className="absolute right-3 text-[var(--text-secondary)] pointer-events-none flex items-center">
            {rightIcon}
          </span>
        )}
      </div>
      {(errorText || helperText) && (
        <p
          role={hasError ? "alert" : undefined}
          className={`text-[12px] leading-4 font-medium ${
            hasError
              ? "text-[var(--status-bahaya-fg)]"
              : "text-[var(--text-secondary)]"
          }`}
        >
          {errorText ?? helperText}
        </p>
      )}
    </div>
  );
}

/* ============================================================================
 * 5. ALERT (Figma Node 9:276)
 * Title states WHAT happened; body states WHAT action to take.
 * ============================================================================ */
export type AlertStatus = "Info" | "Waspada" | "Bahaya";

export function Alert({
  status = "Info",
  title,
  description,
  action,
  className = "",
}: {
  status?: AlertStatus;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const styles: Record<
    AlertStatus,
    { wrapper: string; titleCls: string; Icon: typeof CloudSun }
  > = {
    Info: {
      wrapper:
        "bg-[var(--bg-brand-subtle)] border-[var(--border-brand)] text-[var(--text-brand)]",
      titleCls: "text-[var(--text-brand)]",
      Icon: CloudSun,
    },
    Waspada: {
      wrapper:
        "bg-[var(--status-waspada-bg)] border-[var(--status-waspada-solid)] text-[var(--status-waspada-fg)]",
      titleCls: "text-[var(--status-waspada-fg)]",
      Icon: TriangleAlert,
    },
    Bahaya: {
      wrapper:
        "bg-[var(--status-bahaya-bg)] border-[var(--status-bahaya-solid)] text-[var(--status-bahaya-fg)]",
      titleCls: "text-[var(--status-bahaya-fg)]",
      Icon: OctagonAlert,
    },
  };

  const { wrapper, titleCls, Icon } = styles[status];

  return (
    <div
      role="status"
      className={`border rounded-[var(--radius-md)] p-[14px] flex items-start gap-3 w-full ${wrapper} ${className}`}
    >
      <Icon className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <p className={`text-[16px] leading-6 font-semibold ${titleCls}`}>
          {title}
        </p>
        <p className="text-[14px] leading-5 font-normal text-[var(--text-primary)]">
          {description}
        </p>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. TABS (Figma Node 9:237)
 * 44px touch target, active white surface + Elevation/Raised.
 * ============================================================================ */
export function Tabs<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--bg-subtle)] ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`h-11 px-[14px] min-w-[80px] rounded-[var(--radius-sm)] text-[14px] leading-5 font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
              active
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] elevation-raised"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 7. STEP PROGRESS BAR (Figma Node 32:344 / 41:601 - 3-segment bar)
 * ============================================================================ */
export function StepProgress({
  step,
  total = 3,
  caption,
}: {
  step: number;
  total?: number;
  caption: string;
}) {
  return (
    <div className="flex flex-col gap-3 w-full">
      <div
        className="grid gap-[6px] w-full"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        aria-label={caption}
      >
        {Array.from({ length: total }).map((_, idx) => {
          const filled = idx < step;
          return (
            <div
              key={idx}
              className={`h-[6px] rounded-full transition-colors ${
                filled ? "bg-[var(--bg-brand)]" : "bg-[var(--bg-strong)]"
              }`}
            />
          );
        })}
      </div>
      <p className="text-[12px] leading-4 font-medium text-[var(--text-secondary)]">
        {caption}
      </p>
    </div>
  );
}
