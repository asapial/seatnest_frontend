"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { applyFormError } from "@/components/auth/form-errors";
import { BackLink, DashCard, PageHeader } from "@/components/dashboard/page-parts";
import { HostelRoomManager } from "@/components/manager/hostel-rooms-manager";
import { useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { SelectField, TextField, TextareaField } from "@/components/ui/field";
import { SmartImage } from "@/components/ui/media";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { ApiError, getErrorMessage } from "@/lib/api/core";
import { createHostel, getHostel, updateHostel } from "@/lib/api/hostels";
import { useApiData } from "@/lib/hooks";
import type { Hostel, HostelPayload } from "@/lib/types";
import { hostelSchema, splitFacilities, validate, type HostelFormValues } from "@/lib/validation";

type HostelGender = HostelFormValues["gender"];

function initialValues(hostel?: Hostel): HostelFormValues {
  const gender: HostelGender =
    hostel && (hostel.gender === "MALE" || hostel.gender === "FEMALE" || hostel.gender === "ANY")
      ? hostel.gender
      : "ANY";
  return {
    name: hostel?.name ?? "",
    area: hostel?.area ?? "",
    address: hostel?.address ?? "",
    gender,
    facilities: hostel?.facilities?.join(", ") ?? "",
    description: hostel?.description ?? "",
    image: hostel?.image ?? "",
  };
}

/* ── Hostel form (create + edit) ─────────────────────────────────────────── */

export function HostelForm({ hostel }: { hostel?: Hostel }) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = Boolean(hostel);
  const [values, setValues] = useState<HostelFormValues>(() => initialValues(hostel));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof HostelFormValues>(key: K, value: HostelFormValues[K]) {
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
    if (saving) return;
    setFormError(null);

    const result = validate(hostelSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});

    const next = result.data;
    const image = next.image.trim();
    const payload: HostelPayload = {
      name: next.name.trim(),
      area: next.area.trim(),
      address: next.address.trim(),
      gender: next.gender,
      facilities: splitFacilities(next.facilities ?? ""),
      description: (next.description ?? "").trim(),
      image: image === "" ? null : image,
    };

    setSaving(true);
    try {
      if (hostel) {
        await updateHostel(hostel.id, payload);
      } else {
        const createdId = await createHostel(payload);
        toast.success(
          createdId
            ? `"${payload.name}" was created. Add rooms and seats next.`
            : `"${payload.name}" was created.`,
        );
        router.push(
          createdId
            ? `/dashboard/manager/hostels/${encodeURIComponent(createdId)}/edit`
            : "/dashboard/manager/hostels",
        );
        return;
      }
    } catch (error) {
      applyFormError(error, {
        knownFields: ["name", "area", "address", "gender", "facilities", "description", "image"],
        aliases: {
          hostelName: "name",
          location: "area",
          coverImage: "image",
          coverPhoto: "image",
          photo: "image",
          imageUrl: "image",
          amenities: "facilities",
          about: "description",
        },
        setErrors,
        setFormError,
      });
      setSaving(false);
      return;
    }

    toast.success(`"${payload.name}" was updated.`);
    router.push("/dashboard/manager/hostels");
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      {!isEdit ? (
        <Alert tone="info" title="Two quick steps">
          Save the hostel details first. On the next screen you&apos;ll add rooms and seats so students can book.
        </Alert>
      ) : null}
      {formError ? (
        <Alert tone="danger" title="We couldn't save this hostel">
          {formError}
        </Alert>
      ) : null}

      <DashCard
        title="Hostel details"
        description="These details appear on the public listing students browse."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Hostel name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            error={errors.name}
            placeholder="e.g. Green Nest Student Hostel"
            autoComplete="organization"
            maxLength={100}
            disabled={saving}
          />
          <TextField
            label="Area"
            value={values.area}
            onChange={(event) => update("area", event.target.value)}
            error={errors.area}
            placeholder="e.g. Mohammadpur"
            hint="The neighbourhood students search by."
            maxLength={60}
            disabled={saving}
          />
          <TextField
            label="Full address"
            value={values.address}
            onChange={(event) => update("address", event.target.value)}
            error={errors.address}
            placeholder="House, road, block, landmark"
            maxLength={200}
            disabled={saving}
          />
          <SelectField
            label="Who can stay here?"
            value={values.gender}
            onChange={(event) => update("gender", event.target.value as HostelGender)}
            error={errors.gender}
            hint="Co-ed hostels accept any student; boys-only and girls-only hostels only accept matching profiles."
            disabled={saving}
          >
            <option value="ANY">Co-ed / any student</option>
            <option value="MALE">Boys only</option>
            <option value="FEMALE">Girls only</option>
          </SelectField>

          <div className="sm:col-span-2">
            <TextField
              label="Cover photo URL (optional)"
              value={values.image}
              onChange={(event) => update("image", event.target.value)}
              error={errors.image}
              type="text"
              inputMode="url"
              placeholder="https://example.com/hostel-photo.jpg"
              hint="Paste a public link to a landscape photo of the hostel."
              disabled={saving}
            />
            <div className="mt-3 flex items-center gap-3">
              <SmartImage
                src={values.image.trim() || null}
                alt="Hostel cover photo preview"
                className="h-20 w-32 shrink-0 rounded-xl border border-line"
              />
              <p className="text-xs leading-relaxed text-ink-muted">
                Preview of your cover photo. Leave the field blank to use the default SeatNest pattern.
              </p>
            </div>
          </div>
        </div>
      </DashCard>

      <DashCard
        title="Facilities & description"
        description="Help students picture what living here is like."
      >
        <div className="grid gap-5">
          <TextField
            label="Facilities"
            value={values.facilities ?? ""}
            onChange={(event) => update("facilities", event.target.value)}
            error={errors.facilities}
            placeholder="Wi-Fi, 24/7 water, generator, CCTV, laundry"
            hint="Separate each facility with a comma. They appear as tags on the listing."
            maxLength={300}
            disabled={saving}
          />
          <TextareaField
            label="Description"
            value={values.description ?? ""}
            onChange={(event) => update("description", event.target.value)}
            error={errors.description}
            rows={5}
            maxLength={1000}
            placeholder="Tell students what makes this hostel a good place to stay — rooms, meals, rules, nearby campuses."
            hint="Optional, up to 1000 characters."
            disabled={saving}
          />
        </div>
      </DashCard>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        <Link
          href="/dashboard/manager/hostels"
          aria-disabled={saving || undefined}
          onClick={(event) => {
            if (saving) event.preventDefault();
          }}
          className={buttonClasses({
            variant: "outline",
            size: "md",
            className: saving ? "pointer-events-none opacity-55" : undefined,
          })}
        >
          Cancel
        </Link>
        <Button type="submit" variant="primary" loading={saving} disabled={saving}>
          {saving
            ? isEdit
              ? "Saving…"
              : "Creating…"
            : isEdit
              ? "Save changes"
              : "Create hostel & add rooms"}
        </Button>
      </div>
    </form>
  );
}

/* ── New hostel view ─────────────────────────────────────────────────────── */

export function HostelNewView() {
  return (
    <div>
      <BackLink href="/dashboard/manager/hostels">Back to hostels</BackLink>
      <div className="mt-4">
        <PageHeader
          eyebrow="Manager workspace"
          title="Add a hostel"
          description="Start with the basics. After saving you can add rooms and seats, then update the listing any time."
        />
      </div>
      <div className="mt-6">
        <HostelForm />
      </div>
    </div>
  );
}

/* ── Edit hostel view (details + rooms & seats) ──────────────────────────── */

export function HostelEditView({ hostelId }: { hostelId: string }) {
  const { data: hostel, error, loading, refetch } = useApiData(`manager:hostel:${hostelId}`, () =>
    getHostel(hostelId),
  );

  if (loading && !hostel) return <HostelEditSkeleton />;

  if (!hostel) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div>
        <BackLink href="/dashboard/manager/hostels">Back to hostels</BackLink>
        <div className="mt-5">
          {notFound ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden />}
              title="We couldn't find this hostel"
              description="It may have been deleted, or the link is out of date. Open your hostels to pick another one."
              action={
                <Link
                  href="/dashboard/manager/hostels"
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  Back to hostels
                </Link>
              }
            />
          ) : (
            <ErrorState
              title="We couldn't load this hostel"
              message={getErrorMessage(error)}
              onRetry={refetch}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackLink href="/dashboard/manager/hostels">Back to hostels</BackLink>
      <div className="mt-4">
        <PageHeader
          eyebrow="Manager workspace"
          title={
            <span className="flex flex-wrap items-center gap-2.5">
              <span className="break-words">Edit {hostel.name}</span>
              <Badge tone={hostel.isActive ? "success" : "neutral"} dot>
                {hostel.isActive ? "Active" : "Inactive"}
              </Badge>
            </span>
          }
          description="Update the details students see, then add or edit the rooms and seats below."
        />
      </div>
      <div className="mt-6">
        <HostelForm key={hostel.id} hostel={hostel} />
      </div>
      <div className="mt-8">
        <HostelRoomManager hostel={hostel} onChanged={refetch} />
      </div>
    </div>
  );
}

export function HostelEditSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading hostel" className="space-y-6">
      <Skeleton className="h-4 w-28" />
      <div className="space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      <div className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
        <Skeleton className="h-5 w-40" />
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ))}
          <div className="space-y-2 sm:col-span-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-20 w-32 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
        <Skeleton className="h-5 w-36" />
        <div className="mt-5 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
