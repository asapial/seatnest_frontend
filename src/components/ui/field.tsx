"use client";

import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function inputClasses(hasError?: boolean): string {
  return cn(
    "w-full rounded-xl border bg-card text-[15px] text-ink placeholder:text-ink-muted/55 transition-[border-color,box-shadow] duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-paper-deep/60 disabled:text-ink-muted",
    hasError
      ? "border-brick focus:border-brick focus:ring-brick/15"
      : "border-line-strong hover:border-ink-muted/60 focus:border-pine focus:ring-pine/15",
  );
}

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-ink-soft">
      {children}
    </label>
  );
}

function FieldMessage({
  error,
  hint,
  errorId,
  hintId,
}: {
  error?: string;
  hint?: ReactNode;
  errorId: string;
  hintId: string;
}) {
  if (error) {
    return (
      <p id={errorId} role="alert" className="mt-1.5 text-[13px] font-medium leading-snug text-danger">
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={hintId} className="mt-1.5 text-[12.5px] leading-snug text-ink-muted">
        {hint}
      </p>
    );
  }
  return null;
}

/* ── Text ────────────────────────────────────────────────────────────────── */

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  containerClassName?: string;
}

export function TextField({
  label,
  error,
  hint,
  leading,
  trailing,
  containerClassName,
  id,
  className,
  ...rest
}: TextFieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  return (
    <div className={containerClassName}>
      {label ? <FieldLabel htmlFor={inputId}>{label}</FieldLabel> : null}
      <div className="relative">
        {leading ? (
          <span
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted [&>svg]:h-4 [&>svg]:w-4"
          >
            {leading}
          </span>
        ) : null}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(
            inputClasses(Boolean(error)),
            "h-11",
            leading ? "pl-10" : "pl-3.5",
            trailing ? "pr-11" : "pr-3.5",
            className,
          )}
          {...rest}
        />
        {trailing ? (
          <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</span>
        ) : null}
      </div>
      <FieldMessage error={error} hint={hint} errorId={errorId} hintId={hintId} />
    </div>
  );
}

/* ── Password ────────────────────────────────────────────────────────────── */

export type PasswordFieldProps = Omit<TextFieldProps, "type" | "trailing">;

export function PasswordField({ ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-mist hover:text-ink"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      }
    />
  );
}

/* ── Select ──────────────────────────────────────────────────────────────── */

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
  containerClassName?: string;
}

export function SelectField({
  label,
  error,
  hint,
  containerClassName,
  id,
  className,
  children,
  ...rest
}: SelectFieldProps) {
  const auto = useId();
  const selectId = id ?? auto;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;
  return (
    <div className={containerClassName}>
      {label ? <FieldLabel htmlFor={selectId}>{label}</FieldLabel> : null}
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(
            inputClasses(Boolean(error)),
            "h-11 appearance-none pl-3.5 pr-9 disabled:opacity-70",
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
        />
      </div>
      <FieldMessage error={error} hint={hint} errorId={errorId} hintId={hintId} />
    </div>
  );
}

/* ── Textarea ────────────────────────────────────────────────────────────── */

export interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
  containerClassName?: string;
}

export function TextareaField({
  label,
  error,
  hint,
  containerClassName,
  id,
  className,
  rows = 4,
  ...rest
}: TextareaFieldProps) {
  const auto = useId();
  const areaId = id ?? auto;
  const errorId = `${areaId}-error`;
  const hintId = `${areaId}-hint`;
  return (
    <div className={containerClassName}>
      {label ? <FieldLabel htmlFor={areaId}>{label}</FieldLabel> : null}
      <textarea
        id={areaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={cn(inputClasses(Boolean(error)), "resize-y px-3.5 py-2.5 leading-relaxed", className)}
        {...rest}
      />
      <FieldMessage error={error} hint={hint} errorId={errorId} hintId={hintId} />
    </div>
  );
}

/* ── Checkbox ────────────────────────────────────────────────────────────── */

export interface CheckboxFieldProps {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: ReactNode;
  error?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function CheckboxField({
  label,
  checked,
  onChange,
  hint,
  error,
  disabled,
  id,
  className,
}: CheckboxFieldProps) {
  const auto = useId();
  const boxId = id ?? auto;
  return (
    <div className={className}>
      <label
        htmlFor={boxId}
        className={cn(
          "flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-ink transition-colors hover:border-pine/40",
          error && "border-brick",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <input
          id={boxId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-pine"
        />
        <span className="min-w-0">
          <span className="font-medium">{label}</span>
          {hint ? <span className="mt-0.5 block text-[12.5px] text-ink-muted">{hint}</span> : null}
        </span>
      </label>
      {error ? (
        <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
