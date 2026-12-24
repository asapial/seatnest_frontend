"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ShieldCheck, Upload } from "lucide-react";
import { applyFormError } from "@/components/auth/form-errors";
import { DashCard, PageHeader } from "@/components/dashboard/page-parts";
import { useAuth, useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Avatar } from "@/components/ui/media";
import { updateProfile } from "@/lib/api/auth";
import { apiRequest, getErrorMessage } from "@/lib/api/core";
import { normalizeGender, roleLabel } from "@/lib/identity";
import type { User } from "@/lib/types";
import { normalizePhone, profileSchema, validate, type ProfileValues } from "@/lib/validation";

type GenderValue = ProfileValues["gender"];

function toGenderValue(value: string): GenderValue {
  const normalized = normalizeGender(value);
  return normalized === "MALE" || normalized === "FEMALE" || normalized === "OTHER" ? normalized : "";
}

function valuesFromUser(user: User): ProfileValues {
  return {
    name: (user.name ?? "").trim(),
    image: (user.image ?? "").trim(),
    gender: toGenderValue(user.gender),
    phone: (user.phone ?? "").trim(),
  };
}

export function ProfileView() {
  const { user } = useAuth();
  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Keep your contact details and photo up to date so hostel managers can reach you about your seat."
      />
      {user ? <ProfileForm key={user.id} user={user} /> : null}
    </div>
  );
}

function ProfileForm({ user }: { user: User }) {
  const { refreshUser, isDemoAdmin } = useAuth();
  const toast = useToast();
  const readOnly = isDemoAdmin || user.isDemo;
  const genderLocked = readOnly || user.hasActiveBooking;

  const [initial, setInitial] = useState<ProfileValues>(() => valuesFromUser(user));
  const [values, setValues] = useState<ProfileValues>(() => valuesFromUser(user));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handlePhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || readOnly || uploading) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, or WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }

    setUploading(true);
    setFormError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.readAsDataURL(file);
      });

      const response = await apiRequest<{ url?: string }>("/api/uploads/imgbb", {
        method: "POST",
        body: { image: dataUrl, name: file.name.slice(0, 60) },
        auth: "required",
      });
      const url = response.data?.url?.trim();
      if (!url) throw new Error("Upload did not return an image URL.");
      update("image", url);
      toast.success("Photo uploaded to ImgBB. Click Save changes to keep it.");
    } catch (uploadError) {
      setFormError(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  }

  const dirty =
    values.name.trim() !== initial.name ||
    values.image.trim() !== initial.image ||
    values.gender !== initial.gender ||
    values.phone.trim() !== initial.phone;

  function update<K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  }

  function handleReset() {
    setValues(initial);
    setErrors({});
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || readOnly) return;
    setFormError(null);

    const result = validate(profileSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    const next = result.data;
    const name = next.name.trim();
    const image = next.image.trim();
    const phone = next.phone.trim();

    // Only the fields the student actually changed are sent — never the role.
    const patch: Record<string, unknown> = {};
    if (name !== initial.name) patch.name = name;
    if (image !== initial.image) patch.image = image === "" ? null : image;
    if (next.gender !== initial.gender && !genderLocked) patch.gender = next.gender;
    if (phone !== initial.phone) patch.phone = normalizePhone(phone);

    if (Object.keys(patch).length === 0) {
      toast.info(
        genderLocked && next.gender !== initial.gender
          ? "Gender can't be changed while you have an active booking."
          : "Nothing has changed yet.",
      );
      return;
    }

    setSaving(true);
    try {
      await updateProfile(patch);
      await refreshUser();
    } catch (error) {
      applyFormError(error, {
        knownFields: ["name", "image", "gender", "phone"],
        aliases: {
          photo: "image",
          photoUrl: "image",
          avatar: "image",
          avatarUrl: "image",
          profileImage: "image",
          imageUrl: "image",
          phoneNumber: "phone",
          mobile: "phone",
          mobileNumber: "phone",
          contactPhone: "phone",
          fullName: "name",
        },
        setErrors,
        setFormError,
      });
      setSaving(false);
      return;
    }

    const saved: ProfileValues = {
      name,
      image,
      gender: typeof patch.gender === "string" ? next.gender : initial.gender,
      phone: typeof patch.phone === "string" ? patch.phone : phone,
    };
    setInitial(saved);
    setValues(saved);
    setErrors({});
    setFormError(null);
    setSaving(false);
    toast.success("Profile updated.");
  }

  const previewName = values.name.trim() || user.name;
  const role = roleLabel(user.role);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form noValidate onSubmit={handleSubmit} className="min-w-0 space-y-6">
        {readOnly ? (
          <Alert tone="warning" title="Demo accounts are read-only">
            Log out and create your own account to update your profile.
          </Alert>
        ) : null}
        {formError ? (
          <Alert tone="danger" title="We couldn't save your profile">
            {formError}
          </Alert>
        ) : null}

        <DashCard
          title="Personal details"
          description="These details help managers recognise you and reach you about your booking."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label="Full name"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              error={errors.name}
              autoComplete="name"
              maxLength={80}
              placeholder="Your full name"
              disabled={saving || readOnly}
            />
            <TextField
              label="Email address"
              value={user.email}
              disabled
              readOnly
              hint="Email can't be changed here."
            />
            <TextField
              label="Mobile number"
              value={values.phone}
              onChange={(event) => update("phone", event.target.value)}
              error={errors.phone}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01712345678"
              hint="Used by hostel managers to contact you about your seat."
              disabled={saving || readOnly}
            />
            <SelectField
              label="Gender"
              value={values.gender}
              onChange={(event) => update("gender", event.target.value as GenderValue)}
              error={errors.gender}
              hint={
                user.hasActiveBooking
                  ? "You can change this after your active booking ends."
                  : "Rooms are shown to students whose gender matches the room."
              }
              disabled={saving || genderLocked}
            >
              <option value="">Select gender</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </SelectField>
            <div className="space-y-3 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[13px] font-medium text-ink-soft">Profile photo</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                  disabled={saving || uploading || readOnly}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={uploading}
                  disabled={saving || uploading || readOnly}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden />
                  {uploading ? "Uploading…" : "Upload to ImgBB"}
                </Button>
              </div>
              <TextField
                label="Photo URL"
                value={values.image}
                onChange={(event) => update("image", event.target.value)}
                error={errors.image}
                type="text"
                inputMode="url"
                placeholder="https://i.ibb.co/..."
                hint="Upload a photo with ImgBB above or paste a public URL. Leave blank to use your initials."
                disabled={saving || uploading || readOnly}
              />
            </div>
            <TextField
              label="Account type"
              value={role}
              disabled
              readOnly
              hint="Roles are managed by SeatNest admins."
              containerClassName="sm:col-span-2"
            />
          </div>
        </DashCard>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={saving || readOnly || !dirty}
          >
            Reset changes
          </Button>
          <Button type="submit" variant="primary" loading={saving} disabled={saving || readOnly || !dirty}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>

      <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
        <section
          aria-label="Profile preview"
          className="rounded-3xl border border-line bg-card p-5 text-center shadow-card"
        >
          <Avatar name={previewName} src={values.image.trim() || null} size="xl" className="mx-auto" />
          <h2 className="mt-3 break-words font-display text-lg font-semibold tracking-tight text-ink">
            {previewName}
          </h2>
          <p className="break-words text-[13px] text-ink-muted">{user.email}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            <Badge tone="accent">{role}</Badge>
            {readOnly ? <Badge tone="warning">Demo · read-only</Badge> : null}
            {user.emailVerified ? (
              <Badge tone="success" dot>
                Email verified
              </Badge>
            ) : (
              <Badge tone="warning" dot>
                Email unverified
              </Badge>
            )}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            This is how your photo and name appear across SeatNest. The preview updates as you edit the photo URL.
          </p>
        </section>

        <section className="rounded-3xl border border-line bg-card p-5 shadow-card">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-pine">
              <ShieldCheck className="h-4.5 w-4.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold tracking-tight text-ink">
                Why gender matters
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                Hostel rooms are listed for boys, girls or co-ed. Your gender must match a room before you can apply
                for a seat.
              </p>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
