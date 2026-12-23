"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, QrCode, ShieldCheck, ShieldOff, Smartphone } from "lucide-react";
import { applyFormError } from "@/components/auth/form-errors";
import { DashCard, PageHeader } from "@/components/dashboard/page-parts";
import { useAuth, useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { PasswordField, TextField } from "@/components/ui/field";
import { SmartImage } from "@/components/ui/media";
import { InlineSpinner } from "@/components/ui/states";
import {
  changePassword,
  confirmTotp,
  disableTotp,
  enableTotp,
  type TotpSetup,
} from "@/lib/api/auth";
import { ApiError, getErrorMessage } from "@/lib/api/core";
import { changePasswordSchema, validate } from "@/lib/validation";

export function SecurityView() {
  const { user, isDemoAdmin } = useAuth();
  if (!user) return null;
  const readOnly = isDemoAdmin || user.isDemo;

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Security"
        description="Change your password and choose how you protect your SeatNest account when you sign in."
      />
      {readOnly ? (
        <Alert tone="warning" title="Demo accounts are read-only" className="mt-6">
          Log out and create your own account to change its password or two-factor settings.
        </Alert>
      ) : null}
      <div className="mt-6 space-y-6">
        <ChangePasswordCard readOnly={readOnly} />
        <TwoFactorCard readOnly={readOnly} enabled={user.twoFactorEnabled} />
      </div>
    </div>
  );
}

/* ── Change password ─────────────────────────────────────────────────────── */

function ChangePasswordCard({ readOnly }: { readOnly: boolean }) {
  const toast = useToast();
  const [values, setValues] = useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update(key: "oldPassword" | "newPassword" | "confirmPassword", value: string) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;
    setFormError(null);

    const result = validate(changePasswordSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await changePassword(result.data.oldPassword, result.data.newPassword);
    } catch (error) {
      applyFormError(error, {
        knownFields: ["oldPassword", "newPassword", "confirmPassword"],
        aliases: {
          currentPassword: "oldPassword",
          password: "newPassword",
          confirmNewPassword: "confirmPassword",
          newPasswordConfirmation: "confirmPassword",
          passwordConfirmation: "confirmPassword",
        },
        setErrors,
        setFormError,
      });
      setSaving(false);
      return;
    }
    setValues({ oldPassword: "", newPassword: "", confirmPassword: "" });
    setErrors({});
    setFormError(null);
    setSaving(false);
    toast.success("Password changed. Use your new password next time you sign in.");
  }

  return (
    <DashCard
      title={
        <span className="flex items-center gap-2">
          <KeyRound className="h-4.5 w-4.5 text-pine" aria-hidden />
          Change password
        </span>
      }
      description="Choose a password you don't use anywhere else. You'll stay signed in on this device."
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {formError ? (
          <Alert tone="danger" title="We couldn't change your password">
            {formError}
          </Alert>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordField
            label="Current password"
            value={values.oldPassword}
            onChange={(event) => update("oldPassword", event.target.value)}
            error={errors.oldPassword}
            autoComplete="current-password"
            placeholder="Enter your current password"
            containerClassName="sm:col-span-2"
            disabled={saving || readOnly}
          />
          <PasswordField
            label="New password"
            value={values.newPassword}
            onChange={(event) => update("newPassword", event.target.value)}
            error={errors.newPassword}
            autoComplete="new-password"
            hint="At least 8 characters with a letter and a number."
            placeholder="Enter a new password"
            disabled={saving || readOnly}
          />
          <PasswordField
            label="Confirm new password"
            value={values.confirmPassword}
            onChange={(event) => update("confirmPassword", event.target.value)}
            error={errors.confirmPassword}
            autoComplete="new-password"
            placeholder="Re-enter the new password"
            disabled={saving || readOnly}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={saving} disabled={saving || readOnly}>
            {saving ? "Updating…" : "Update password"}
          </Button>
        </div>
      </form>
    </DashCard>
  );
}

/* ── Two-factor authentication ───────────────────────────────────────────── */

function TwoFactorCard({ readOnly, enabled }: { readOnly: boolean; enabled: boolean }) {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"enable" | "confirm" | "disable" | null>(null);
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);

  async function handleEnable() {
    if (busy || readOnly) return;
    setFormError(null);
    setBusy("enable");
    try {
      const result = await enableTotp();
      if (!result.qrCode && !result.secret && !result.otpauthUrl) {
        setFormError("The server didn't return setup details. Please try again.");
      } else {
        setSetup(result);
        setCode("");
        setCodeError(undefined);
      }
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
    setBusy(null);
  }

  async function handleConfirm() {
    if (busy || readOnly) return;
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setCodeError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setCodeError(undefined);
    setFormError(null);
    setBusy("confirm");
    try {
      await confirmTotp(trimmed);
      await refreshUser();
    } catch (error) {
      const fieldMessage =
        error instanceof ApiError
          ? (error.fieldErrors.code ?? error.fieldErrors.otp ?? error.fieldErrors.token)
          : undefined;
      if (fieldMessage) setCodeError(fieldMessage);
      else setFormError(getErrorMessage(error));
      setBusy(null);
      return;
    }
    setSetup(null);
    setCode("");
    setBusy(null);
    toast.success("Two-factor authentication is on. You'll be asked for a code next time you sign in.");
  }

  async function handleDisable() {
    if (busy || readOnly) return;
    setDisableError(null);
    setBusy("disable");
    try {
      await disableTotp();
      await refreshUser();
    } catch (error) {
      setDisableError(getErrorMessage(error));
      setBusy(null);
      return;
    }
    setDisableOpen(false);
    setBusy(null);
    setFormError(null);
    setSetup(null);
    toast.success("Two-factor authentication is off.");
  }

  return (
    <DashCard
      title={
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-pine" aria-hidden />
          Two-factor authentication
        </span>
      }
      description="Add a 6-digit code from an authenticator app on top of your password when you sign in."
      action={
        <Badge tone={enabled ? "success" : "neutral"} dot>
          {enabled ? "On" : "Off"}
        </Badge>
      }
    >
      {formError ? (
        <Alert tone="danger" title="Two-factor update failed" className="mb-4">
          {formError}
        </Alert>
      ) : null}

      {enabled ? (
        <div>
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-paper p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
              <ShieldCheck className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">
                Two-factor authentication is protecting your account
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                When you sign in with your password, you&apos;ll also be asked for the 6-digit code from your
                authenticator app. If you lose access to the app, contact a SeatNest admin.
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              variant="dangerOutline"
              size="md"
              disabled={readOnly || busy !== null}
              onClick={() => {
                setDisableError(null);
                setDisableOpen(true);
              }}
            >
              <ShieldOff className="h-4 w-4" aria-hidden />
              Turn off two-factor
            </Button>
            {busy === "disable" ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted">
                <InlineSpinner />
                Turning off…
              </span>
            ) : null}
          </div>
        </div>
      ) : setup ? (
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[220px] lg:mx-0">
            <div className="rounded-3xl border border-line bg-paper p-3">
              {setup.qrCode ? (
                <SmartImage
                  src={setup.qrCode}
                  alt="QR code to add SeatNest to your authenticator app"
                  className="aspect-square w-full rounded-2xl bg-white"
                  imgClassName="object-contain p-2"
                />
              ) : (
                <div className="grid aspect-square w-full place-items-center rounded-2xl border border-dashed border-line-strong bg-paper-deep/50 text-center text-[13px] text-ink-muted">
                  <div>
                    <QrCode className="mx-auto h-8 w-8 text-ink-muted" aria-hidden />
                    <p className="mt-2 px-3">No QR code was shared. Use the setup key instead.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold tracking-tight text-ink">
              Scan the QR code, then enter a code
            </h3>
            <ol className="mt-2 space-y-1 text-[13px] leading-relaxed text-ink-muted">
              <li>1. Open your authenticator app (Google Authenticator, Authy, 1Password and similar).</li>
              <li>2. Scan the QR code, or enter the setup key below by hand.</li>
              <li>3. Type the 6-digit code the app shows to finish turning two-factor on.</li>
            </ol>

            {setup.secret ? (
              <div className="mt-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                  Setup key (manual entry)
                </p>
                <code className="mt-1.5 block select-all break-all rounded-xl border border-line bg-paper px-3.5 py-2.5 font-mono text-sm font-semibold tracking-wider text-ink">
                  {setup.secret}
                </code>
              </div>
            ) : null}

            {setup.otpauthUrl && setup.otpauthUrl.toLowerCase().startsWith("otpauth://") ? (
              <a
                href={setup.otpauthUrl}
                className="mt-3 inline-flex text-[13px] font-medium text-pine underline-offset-2 hover:underline"
              >
                Open setup link in your authenticator app
              </a>
            ) : null}

            {setup.backupCodes.length > 0 ? (
              <div className="mt-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                  Backup codes — keep these somewhere safe
                </p>
                <ul className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {setup.backupCodes.map((backupCode, index) => (
                    <li
                      key={`${backupCode}-${index}`}
                      className="rounded-lg border border-line bg-paper px-2.5 py-1.5 text-center font-mono text-[12.5px] text-ink"
                    >
                      {backupCode}
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  Each code works once if you lose access to your authenticator app.
                </p>
              </div>
            ) : null}

            <div className="mt-5 rounded-2xl border border-line bg-paper p-4">
              <TextField
                label="6-digit code from your app"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  if (codeError) setCodeError(undefined);
                }}
                error={codeError}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                maxLength={6}
                className="font-mono tracking-[0.3em]"
                hint="Codes refresh every 30 seconds — use the current one."
                disabled={busy !== null}
              />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  loading={busy === "confirm"}
                  disabled={busy !== null || readOnly}
                  onClick={() => void handleConfirm()}
                >
                  {busy === "confirm" ? "Verifying…" : "Verify & turn on"}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy !== null}
                  onClick={() => {
                    setSetup(null);
                    setCode("");
                    setCodeError(undefined);
                    setFormError(null);
                  }}
                >
                  Cancel setup
                </Button>
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-ink-muted">
                <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                Two-factor isn&apos;t active until you verify a code. If you cancel, nothing changes.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mist text-pine">
                <ShieldOff className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Two-factor authentication is off</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                  Your password alone protects your account. Turn on two-factor to add a 6-digit code from an
                  authenticator app when you sign in.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              loading={busy === "enable"}
              disabled={readOnly || busy !== null}
              onClick={() => void handleEnable()}
              className="shrink-0"
            >
              {busy === "enable" ? "Preparing setup…" : "Set up two-factor"}
            </Button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            You&apos;ll need an authenticator app such as Google Authenticator, Authy or 1Password on your phone.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={disableOpen}
        onOpenChange={(open) => {
          if (!open && busy !== "disable") {
            setDisableOpen(false);
            setDisableError(null);
          }
        }}
        title="Turn off two-factor authentication?"
        description="You'll only need your password to sign in. Your account will be less protected until you turn it back on."
        confirmLabel="Turn off two-factor"
        cancelLabel="Keep it on"
        tone="danger"
        loading={busy === "disable"}
        onConfirm={handleDisable}
      >
        {disableError ? (
          <Alert tone="danger" title="We couldn't turn off two-factor">
            {disableError}
          </Alert>
        ) : null}
      </ConfirmDialog>
    </DashCard>
  );
}
