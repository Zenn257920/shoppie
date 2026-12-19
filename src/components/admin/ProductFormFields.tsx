"use client";

import {
  Fragment,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useDispatch } from "react-redux";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { showErrorToast, showToast } from "@/store/uiSlice";
import {
  productFormSchema,
  type ProductFormInput as ProductFormValues,
  type ProductVariantInput,
} from "@/lib/product-schema";
import { resizeImageForUpload } from "@/lib/image-resize";
import { removeImageBackground } from "@/lib/background-removal";

/**
 * Shared product form fields for the admin add + edit forms. One editor
 * for both flows so the fields, validation and photo upload can never
 * drift apart. The parent owns the submit call (POST for add, PATCH for
 * edit) and the surrounding card/heading; this component owns the field
 * state, the photo upload and the client-side validation.
 *
 * Validation is the shared Zod schema from @/lib/product-schema (the same
 * schema the API routes use). Field errors show under the offending
 * field; form-level errors (e.g. no variants at all) use the error line.
 *
 * Variants carry their DB id when editing an existing product; rows
 * without an id are new variants. Rows left fully blank are dropped on
 * submit — in edit mode a dropped row means "delete this variant" (the
 * API refuses that when an active order references it).
 */

/** Validated form values — the inferred type of productFormSchema. */
export type { ProductFormValues, ProductVariantInput };

export interface ProductFormInitial {
  name?: string;
  description?: string;
  basePrice?: string;
  category?: string;
  imageUrl?: string | null;
  /** Extra gallery photos in display order (main photo stays separate). */
  galleryImages?: { url: string }[];
  /** Sample listing — shows the နမူနာ badge on the shop. */
  isSample?: boolean;
  variants?: {
    id?: string;
    size: string;
    color: string;
    stock: number;
    priceOverride: number | null;
    imageUrl?: string | null;
  }[];
}

interface VariantRow {
  id?: string;
  size: string;
  color: string;
  stock: string;
  priceOverride: string;
  /** Per-variant photo URL (null = fall back to the product photo). */
  imageUrl: string | null;
}

/** Gallery cap — mirrors galleryImagesSchema in @/lib/product-schema. */
const MAX_GALLERY_IMAGES = 10;

const emptyRow = (): VariantRow => ({
  size: "",
  color: "",
  stock: "",
  priceOverride: "",
  imageUrl: null,
});

function initialRows(initial: ProductFormInitial): VariantRow[] {
  if (!initial.variants || initial.variants.length === 0) {
    return [emptyRow(), emptyRow()];
  }
  return initial.variants.map((v) => ({
    id: v.id,
    size: v.size,
    color: v.color,
    stock: String(v.stock),
    priceOverride:
      v.priceOverride === null || v.priceOverride === undefined
        ? ""
        : String(v.priceOverride),
    imageUrl: v.imageUrl ?? null,
  }));
}

/** Imperative handle so the drawer shell (X / overlay / Escape) can
 * ask the form to close — the form confirms first when there are
 * unsaved changes. */
export interface ProductFormHandle {
  requestClose: () => void;
}

interface ProductFormFieldsProps {
  formRef?: RefObject<ProductFormHandle | null>;
  initial: ProductFormInitial;
  /** Prefix for label ids — must be unique when several forms share a page. */
  idPrefix: string;
  submitLabel: string;
  busyLabel: string;
  cancelLabel?: string;
  /** Called with the cleaned values; resolves to the success message. */
  onSubmit: (values: ProductFormValues) => Promise<string>;
  /** Called after a successful submit (e.g. refresh the list). */
  onSubmitted?: () => void;
  /** When set, a Cancel button is shown. */
  onCancel?: () => void;
  /** Add form only: clear the fields after a successful submit. */
  resetOnSuccess?: boolean;
  /**
   * Edit mode only: persist a main-photo change IMMEDIATELY (partial
   * PATCH), so uploading a photo is saving it — no separate Save press
   * to forget. Throws on failure; the form reverts the preview.
   * Absent in the add form (no product exists yet to patch).
   */
  onMainPhotoChange?: (url: string | null) => Promise<void>;
  /** Edit mode only: persist the gallery list immediately, same rule. */
  onGalleryChange?: (images: { url: string }[]) => Promise<void>;
}

/** Category options for the dropdown — values must match the seed data
 * (src/db/seed.ts) and the ShopHome filter / ProductCard pastel map.
 * An edit form whose product has a different category (e.g. Kaung's
 * real "Air-Layer T-Shirt" with category "T-shirt") gets its current
 * value added as an extra option below, so editing never loses it. */
const CATEGORY_OPTIONS = [
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "unisex", label: "Unisex" },
  { value: "kids", label: "Kids" },
] as const;

export function ProductFormFields({
  formRef,
  initial,
  idPrefix,
  submitLabel,
  busyLabel,
  cancelLabel = "Cancel",
  onSubmit,
  onSubmitted,
  onCancel,
  resetOnSuccess = false,
  onMainPhotoChange,
  onGalleryChange,
}: ProductFormFieldsProps) {
  const dispatch = useDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  /** One hidden file input shared by all variant rows — the target row
   * index is stored in a ref when its Upload button is clicked. */
  const variantFileInputRef = useRef<HTMLInputElement>(null);
  const variantUploadTargetRef = useRef<number | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  // The current category stays selectable even when it is not one of
  // the four standard ones (see CATEGORY_OPTIONS above).
  const categoryOptions =
    initial.category &&
    !CATEGORY_OPTIONS.some((o) => o.value === initial.category)
      ? [
          ...CATEGORY_OPTIONS,
          { value: initial.category, label: initial.category },
        ]
      : CATEGORY_OPTIONS;

  const [name, setName] = useState(initial.name ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [basePrice, setBasePrice] = useState(initial.basePrice ?? "");
  const [category, setCategory] = useState(initial.category ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(
    initial.imageUrl ?? null,
  );
  /** Last main-photo URL known to be persisted (edit mode). The
   * "Photo saved" badge shows only when the preview matches this —
   * it used to show whenever any photo was present, even one that
   * had never reached the DB (Kaung, 2026-12-14). */
  const [savedImageUrl, setSavedImageUrl] = useState<string | null>(
    initial.imageUrl ?? null,
  );
  const [isSample, setIsSample] = useState(initial.isSample ?? false);
  const [uploading, setUploading] = useState(false);
  /** Index of the variant row whose photo is uploading (null = none).
   * While set, variant rows can't be added/removed (indexes must not
   * shift under the in-flight upload) and submit is disabled. */
  const [uploadingVariant, setUploadingVariant] = useState<number | null>(
    null,
  );
  /** Extra gallery photos in display order (array order = sort_order). */
  const [galleryImages, setGalleryImages] = useState<{ url: string }[]>(
    () => (initial.galleryImages ?? []).map((image) => ({ url: image.url })),
  );
  /** True while gallery files are uploading — submit stays disabled. */
  const [uploadingGallery, setUploadingGallery] = useState(false);
  /** Background-removal progress percent (null = not running). The
   * model downloads on first use, so this can sit at low percents
   * for a while on a slow connection — the button says so. */
  const [removingBg, setRemovingBg] = useState<number | null>(null);
  const [variants, setVariants] = useState<VariantRow[]>(() =>
    initialRows(initial),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Photo upload/save failure, shown inline under the Photo section.
   * The form-level error line sits below the variants — far below the
   * photo controls — so a failed upload used to look like "nothing
   * happened, old photo still there" (Kaung, 2026-12-14). */
  const [photoError, setPhotoError] = useState<string | null>(null);
  /** Per-field errors from the Zod schema, keyed by field ("name",
   * "basePrice", "category") or variant row ("variants.0.stock"). */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** Accordion sections (drawer redesign 2026-12-14): Basic info +
   * Photo open by default, Variants + Description collapsed so the
   * form does not feel huge. Validation re-opens a section that
   * contains an error. */
  const [openSections, setOpenSections] = useState({
    basic: true,
    photo: true,
    variants: false,
    description: false,
  });
  function toggleSection(section: keyof typeof openSections) {
    setOpenSections((open) => ({ ...open, [section]: !open[section] }));
  }

  /**
   * Unsaved-changes guard. Snapshot of the values that only persist
   * on Save; closing the drawer with a different snapshot asks first.
   * In edit mode the main photo + gallery auto-save on upload, so
   * they are excluded — closing never loses them. In add mode nothing
   * is saved yet, so photos count as unsaved work.
   */
  function snapshotOf(values: {
    name: string;
    description: string;
    basePrice: string;
    category: string;
    isSample: boolean;
    variants: VariantRow[];
    imageUrl: string | null;
    galleryImages: { url: string }[];
  }): string {
    const { imageUrl: img, galleryImages: gallery, ...rest } = values;
    return JSON.stringify(
      onMainPhotoChange ? rest : { ...rest, imageUrl: img, galleryImages: gallery },
    );
  }
  const cleanSnapshotRef = useRef<string | null>(null);
  if (cleanSnapshotRef.current === null) {
    cleanSnapshotRef.current = snapshotOf({
      name: initial.name ?? "",
      description: initial.description ?? "",
      basePrice: initial.basePrice ?? "",
      category: initial.category ?? "",
      isSample: initial.isSample ?? false,
      variants: initialRows(initial),
      imageUrl: initial.imageUrl ?? null,
      galleryImages: (initial.galleryImages ?? []).map((image) => ({
        url: image.url,
      })),
    });
  }
  function isDirty(): boolean {
    return (
      snapshotOf({
        name,
        description,
        basePrice,
        category,
        isSample,
        variants,
        imageUrl,
        galleryImages,
      }) !== cleanSnapshotRef.current
    );
  }
  function markClean() {
    cleanSnapshotRef.current = snapshotOf({
      name,
      description,
      basePrice,
      category,
      isSample,
      variants,
      imageUrl,
      galleryImages,
    });
  }
  function requestClose() {
    if (
      isDirty() &&
      !window.confirm("Discard unsaved changes?")
    ) {
      return;
    }
    onCancel?.();
  }
  useImperativeHandle(formRef, () => ({ requestClose }));

  function clearFieldError(key: string) {
    setFieldErrors((errs) => {
      if (!(key in errs)) return errs;
      const next = { ...errs };
      delete next[key];
      return next;
    });
  }

  function clearVariantErrors(index: number) {
    const prefix = `variants.${index}.`;
    setFieldErrors((errs) => {
      if (!Object.keys(errs).some((key) => key.startsWith(prefix))) return errs;
      const next = { ...errs };
      for (const key of Object.keys(next)) {
        if (key.startsWith(prefix)) delete next[key];
      }
      return next;
    });
  }

  function variantErrors(index: number): string[] {
    const prefix = `variants.${index}.`;
    return Object.entries(fieldErrors)
      .filter(([key]) => key.startsWith(prefix))
      .map(([, message]) => message);
  }

  function updateVariant(index: number, patch: Partial<VariantRow>) {
    clearVariantErrors(index);
    setVariants((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  /**
   * Upload one photo (product or variant) and return its URL. Large
   * photos are resized/compressed in the browser first (longest side
   * ≤1600px, JPEG q0.85; transparent PNGs stay PNG — see
   * src/lib/image-resize.ts), so a big phone photo fits the server's
   * unchanged 5 MB limit instead of failing. Throws with the server's
   * error message on failure.
   */
  async function uploadPhoto(file: File): Promise<string | null> {
    const toUpload = await resizeImageForUpload(file);
    const form = new FormData();
    form.append("file", toUpload);
    const res = await fetch("/api/admin/upload-image", {
      method: "POST",
      body: form,
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok) throw new Error(data.error ?? "Image upload failed");
    return data.url ?? null;
  }

  async function handleImageSelect(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPhotoError(null);
    setUploading(true);
    const previous = imageUrl;
    try {
      const url = await uploadPhoto(file);
      if (!url) throw new Error("Image upload failed");
      setImageUrl(url);
      // Edit mode: uploading IS saving. Persist right away so the new
      // photo can never "come back" as the old one because Save was
      // not pressed (the badge used to say "Photo uploaded" while the
      // DB still held the old URL).
      if (onMainPhotoChange) {
        await onMainPhotoChange(url);
        setSavedImageUrl(url);
        dispatch(showToast("Photo saved"));
      } else {
        dispatch(showToast("Photo uploaded"));
      }
    } catch (e) {
      setImageUrl(previous);
      const message = e instanceof Error ? e.message : "Image upload failed";
      setError(message);
      setPhotoError(
        `Photo upload failed — the previous photo is still shown. ${message}`,
      );
      dispatch(showErrorToast(message));
    } finally {
      setUploading(false);
    }
  }

  /**
   * "Remove background" (2026-12-19): pick a photo, the background
   * is removed free in this browser (ORMBG via Transformers.js,
   * lazy-loaded on click — src/lib/background-removal.ts), and the
   * transparent PNG then goes through the exact same resize +
   * upload + auto-save flow as a normal photo pick. On failure
   * nothing is uploaded and the previous photo stays.
   */
  async function handleRemoveBgSelect(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPhotoError(null);
    setRemovingBg(0);
    try {
      const processed = await removeImageBackground(file, setRemovingBg);
      setRemovingBg(null);
      await handleImageSelect(processed);
    } catch {
      setRemovingBg(null);
      // Fall back to the original photo — a failed removal (offline
      // first use, weak device) must never block the upload.
      dispatch(
        showErrorToast(
          "Background removal failed — uploading the original photo instead.",
        ),
      );
      await handleImageSelect(file);
    }
  }

  async function handleRemoveMainPhoto() {
    const previous = imageUrl;
    setPhotoError(null);
    setImageUrl(null);
    if (!onMainPhotoChange) return;
    setUploading(true);
    try {
      await onMainPhotoChange(null);
      setSavedImageUrl(null);
      dispatch(showToast("Photo removed"));
    } catch (e) {
      setImageUrl(previous);
      const message =
        e instanceof Error ? e.message : "Could not remove the photo";
      setError(message);
      setPhotoError(message);
      dispatch(showErrorToast(message));
    } finally {
      setUploading(false);
    }
  }

  /**
   * Per-variant photo upload — the same route + rules as the product
   * photo (POST /api/admin/upload-image: admin only, JPG/PNG/WebP,
   * max 5 MB, Blob in production / local public/uploads in dev). The
   * URL lands on that variant row only; saving the form writes it to
   * variants.image_url via the shared schema.
   */
  async function handleVariantImageSelect(file: File | undefined) {
    const target = variantUploadTargetRef.current;
    if (!file || target === null) return;
    setError(null);
    setUploadingVariant(target);
    try {
      updateVariant(target, { imageUrl: await uploadPhoto(file) });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Image upload failed";
      setError(message);
      setPhotoError(`Variant photo upload failed. ${message}`);
      dispatch(showErrorToast(message));
    } finally {
      setUploadingVariant(null);
    }
  }

  /**
   * Gallery upload — several files at once through the same route +
   * resize as the product photo. Files upload one by one and each
   * success is appended in pick order, so a single failure doesn't
   * lose the rest. The gallery is capped at MAX_GALLERY_IMAGES:
   * extra picks are skipped with a clear message.
   */
  async function handleGallerySelect(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    clearFieldError("galleryImages");
    const picked = Array.from(files);
    const remaining = MAX_GALLERY_IMAGES - galleryImages.length;
    if (remaining <= 0) {
      setError(
        `Gallery is full — a product can have at most ${MAX_GALLERY_IMAGES} gallery photos. Remove one to add another.`,
      );
      return;
    }
    const toUpload = picked.slice(0, remaining);
    if (picked.length > remaining) {
      setError(
        `Only ${remaining} more gallery photo${remaining === 1 ? "" : "s"} can be added (max ${MAX_GALLERY_IMAGES}) — the extra files were skipped.`,
      );
    }
    setUploadingGallery(true);
    const previous = galleryImages;
    let next = galleryImages;
    try {
      for (const file of toUpload) {
        try {
          const url = await uploadPhoto(file);
          if (!url) throw new Error("Image upload failed");
          next = [...next, { url }];
          setGalleryImages(next);
        } catch (e) {
          const message =
            e instanceof Error ? e.message : "Image upload failed";
          setError(message);
          setPhotoError(`Gallery photo upload failed. ${message}`);
          dispatch(showErrorToast(message));
        }
      }
      // Edit mode: persist the gallery immediately (same rule as the
      // main photo — uploading is saving).
      if (onGalleryChange && next.length !== previous.length) {
        await onGalleryChange(next);
        dispatch(showToast("Gallery saved"));
      }
    } catch (e) {
      setGalleryImages(previous);
      const message =
        e instanceof Error ? e.message : "Could not save the gallery";
      setError(message);
      dispatch(showErrorToast(message));
    } finally {
      setUploadingGallery(false);
    }
  }

  async function persistGallery(next: { url: string }[]) {
    const previous = galleryImages;
    setGalleryImages(next);
    if (!onGalleryChange) return;
    setUploadingGallery(true);
    try {
      await onGalleryChange(next);
    } catch (e) {
      setGalleryImages(previous);
      const message =
        e instanceof Error ? e.message : "Could not save the gallery";
      setError(message);
      dispatch(showErrorToast(message));
    } finally {
      setUploadingGallery(false);
    }
  }

  function moveGalleryImage(index: number, direction: -1 | 1) {
    clearFieldError("galleryImages");
    const target = index + direction;
    if (target < 0 || target >= galleryImages.length) return;
    const next = [...galleryImages];
    [next[index], next[target]] = [next[target], next[index]];
    void persistGallery(next);
  }

  function removeGalleryImage(index: number) {
    clearFieldError("galleryImages");
    void persistGallery(galleryImages.filter((_, i) => i !== index));
  }

  function reset() {
    setName("");
    setDescription("");
    setBasePrice("");
    setCategory("");
    setImageUrl(null);
    setSavedImageUrl(null);
    setGalleryImages([]);
    setIsSample(false);
    setVariants([emptyRow(), emptyRow()]);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (variantFileInputRef.current)
      variantFileInputRef.current.value = "";
    if (galleryFileInputRef.current) galleryFileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    // Rows left fully blank are dropped; a dropped row in edit mode means
    // "delete this variant" (the API refuses that when an active order
    // references it).
    const cleanVariants = variants
      .map((v) => ({
        id: v.id,
        size: v.size.trim(),
        color: v.color.trim(),
        stock: v.stock.trim() === "" ? 0 : Number(v.stock),
        priceOverride:
          v.priceOverride.trim() === "" ? null : Number(v.priceOverride),
        imageUrl: v.imageUrl,
      }))
      .filter((v) => v.size !== "" || v.color !== "");

    const parsed = productFormSchema.safeParse({
      name: name.trim(),
      description: description.trim(),
      basePrice: Number(basePrice),
      category: category.trim(),
      imageUrl,
      isSample,
      variants: cleanVariants,
      galleryImages,
    });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      let formError: string | null = null;
      for (const issue of parsed.error.issues) {
        const path = issue.path;
        if (path.length === 0 || (path[0] === "variants" && path.length === 1)) {
          // Form-level (e.g. no variants at all) — shown on the error line.
          formError ??= issue.message;
        } else if (path[0] === "variants" && typeof path[1] === "number") {
          const key = `variants.${path[1]}.${String(path[2] ?? "row")}`;
          errs[key] ??= issue.message;
        } else {
          const key = String(path[0]);
          errs[key] ??= issue.message;
        }
      }
      setFieldErrors(errs);
      if (formError) setError(formError);
      // Never hide an error inside a collapsed section.
      setOpenSections((open) => ({
        basic:
          open.basic ||
          Boolean(errs.name || errs.basePrice || errs.category),
        photo: open.photo || Boolean(errs.imageUrl || errs.galleryImages),
        variants:
          open.variants ||
          Boolean(formError) ||
          Object.keys(errs).some((key) => key.startsWith("variants.")),
        description: open.description || Boolean(errs.description),
      }));
      return;
    }

    setSubmitting(true);
    try {
      const message = await onSubmit(parsed.data);
      setSavedImageUrl(imageUrl);
      // Saved — closing the drawer now must not ask about discarding.
      markClean();
      // Success is a toast now (the old inline success Badge is gone);
      // field errors stay inline below their fields.
      dispatch(showToast(message));
      if (resetOnSuccess) reset();
      onSubmitted?.();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save the product";
      setError(message);
      dispatch(showErrorToast(message));
    } finally {
      setSubmitting(false);
    }
  }

  const filledVariantCount = variants.filter(
    (v) => v.size.trim() !== "" || v.color.trim() !== "",
  ).length;

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5">
        <FormSection
          title="Basic info"
          open={openSections.basic}
          onToggle={() => toggleSection("basic")}
        >
          <div>
            <label
              htmlFor={`${idPrefix}name`}
              className="mb-1 block text-[12.5px] font-extrabold tracking-wide text-muted-foreground uppercase"
            >
              Name
            </label>
            <Input
              id={`${idPrefix}name`}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError("name");
              }}
              placeholder="e.g. Cotton T-shirt"
              className="h-10 rounded-lg"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs font-bold text-destructive">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${idPrefix}price`}
                className="mb-1 block text-[12.5px] font-extrabold tracking-wide text-muted-foreground uppercase"
              >
                Base price (Ks)
              </label>
              <Input
                id={`${idPrefix}price`}
                type="number"
                min={0}
                inputMode="numeric"
                value={basePrice}
                onChange={(e) => {
                  setBasePrice(e.target.value);
                  clearFieldError("basePrice");
                }}
                placeholder="e.g. 15000"
                className="h-10 rounded-lg"
              />
              {fieldErrors.basePrice && (
                <p className="mt-1 text-xs font-bold text-destructive">
                  {fieldErrors.basePrice}
                </p>
              )}
            </div>
            <div>
              <span className="mb-1 block text-[12.5px] font-extrabold tracking-wide text-muted-foreground uppercase">
                Category
              </span>
              {/* shadcn Select (not a native <select>): the open menu is a
                  styled cream panel, not the OS-native list. Empty value
                  shows the placeholder; the schema still requires a
                  category, so submitting without one shows the inline
                  field error below. */}
              <Select
                value={category === "" ? undefined : category}
                onValueChange={(value) => {
                  setCategory(value);
                  clearFieldError("category");
                }}
              >
                <SelectTrigger aria-label="Category" className="h-10 rounded-lg">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.category && (
                <p className="mt-1 text-xs font-bold text-destructive">
                  {fieldErrors.category}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}sample`}
              className="flex cursor-pointer items-center gap-3 text-sm font-bold"
            >
              <input
                id={`${idPrefix}sample`}
                type="checkbox"
                checked={isSample}
                onChange={(e) => setIsSample(e.target.checked)}
                className="h-5 w-5 accent-ink"
              />
              Sample product — show the နမူနာ badge on the shop
            </label>
            <p className="mt-1 text-xs text-muted-foreground">
              Real products should leave this off — the badge is only for
              sample / placeholder listings.
            </p>
          </div>
        </FormSection>

        <FormSection
          title="Photo"
          hint={imageUrl ? undefined : "No photo yet"}
          open={openSections.photo}
          onToggle={() => toggleSection("photo")}
        >
          <div className="flex items-start gap-3.5">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={imageUrl}
                src={imageUrl}
                alt="Product photo preview"
                className="h-24 w-24 shrink-0 rounded-[10px] bg-cream object-contain p-1.5"
              />
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[10px] bg-cream text-xs font-bold text-muted-foreground">
                No photo
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    handleImageSelect(e.target.files?.[0]);
                    // Reset so the same file can be picked again (e.g. after
                    // removing the photo) — without this the browser does not
                    // fire onChange for an identical selection.
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || removingBg !== null}
                >
                  {uploading
                    ? "Uploading…"
                    : imageUrl
                      ? "Change photo"
                      : "Upload photo"}
                </Button>
                <input
                  ref={bgFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    handleRemoveBgSelect(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => bgFileInputRef.current?.click()}
                  disabled={uploading || removingBg !== null}
                >
                  {removingBg !== null
                    ? `Removing background… ${removingBg}%`
                    : "Remove background"}
                </Button>
                {imageUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-lg text-destructive"
                    disabled={uploading}
                    onClick={handleRemoveMainPhoto}
                  >
                    Remove
                  </Button>
                )}
                {imageUrl && !photoError && (
                  <Badge variant="accent">
                    {onMainPhotoChange
                      ? imageUrl === savedImageUrl
                        ? "Photo saved"
                        : "Saving photo…"
                      : "Photo uploaded — saves with the product"}
                  </Badge>
                )}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                JPG / PNG / WebP — large photos are resized automatically
                before upload, so phone photos are fine as they are.
                &ldquo;Remove background&rdquo; cuts the product out onto transparency
                free in this browser. ပထမအကြိမ်မှာ model (~42MB) download
                လုပ်ရလို့ ကြာနိုင်ပါတယ် — ဒီ page ကို ပိတ်မပစ်ပါနဲ့။ နောက်အကြိမ်တွေ
                မြန်သွားပါမယ်။
                {onMainPhotoChange
                  ? " A new photo saves immediately — no need to press Save changes."
                  : ""}
              </p>
              {photoError && (
                <p className="mt-2 text-sm font-bold text-destructive">
                  {photoError}
                </p>
              )}
            </div>
          </div>

          <div>
            <span className="mb-1 block text-[12.5px] font-extrabold tracking-wide text-muted-foreground uppercase">
              Gallery photos ({galleryImages.length} / {MAX_GALLERY_IMAGES})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={galleryFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleGallerySelect(e.target.files);
                  // Reset so the same files can be picked again.
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="rounded-lg"
                onClick={() => galleryFileInputRef.current?.click()}
                disabled={
                  uploadingGallery ||
                  galleryImages.length >= MAX_GALLERY_IMAGES
                }
              >
                {uploadingGallery ? "Uploading…" : "Add gallery photos"}
              </Button>
              {galleryImages.length >= MAX_GALLERY_IMAGES && (
                <span className="text-xs font-bold text-muted-foreground">
                  Gallery is full ({MAX_GALLERY_IMAGES} photos max) — remove
                  one to add another.
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Extra photos shown as thumbnails on the product page, after the
              main photo above. Use the arrows to change their order.
            </p>
            {fieldErrors.galleryImages && (
              <p className="mt-1 text-xs font-bold text-destructive">
                {fieldErrors.galleryImages}
              </p>
            )}
            {galleryImages.length > 0 && (
              <div className="mt-2.5 grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                {galleryImages.map((image, i) => (
                  <div key={`${image.url}-${i}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={`Gallery photo ${i + 1} preview`}
                      className="aspect-square w-full rounded-[10px] bg-cream object-contain p-1.5"
                    />
                    <div className="mt-0.5 flex items-center justify-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-1.5"
                        aria-label={`Move gallery photo ${i + 1} earlier`}
                        disabled={uploadingGallery || i === 0}
                        onClick={() => moveGalleryImage(i, -1)}
                      >
                        ←
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-1.5"
                        aria-label={`Move gallery photo ${i + 1} later`}
                        disabled={
                          uploadingGallery || i === galleryImages.length - 1
                        }
                        onClick={() => moveGalleryImage(i, 1)}
                      >
                        →
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-1.5"
                        aria-label={`Remove gallery photo ${i + 1}`}
                        title="Remove"
                        disabled={uploadingGallery}
                        onClick={() => removeGalleryImage(i)}
                      >
                        ✕
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </FormSection>

        <FormSection
          title="Variants"
          hint={`${filledVariantCount} variant${filledVariantCount === 1 ? "" : "s"}`}
          open={openSections.variants}
          onToggle={() => toggleSection("variants")}
        >
          <div className="space-y-2.5">
            <div className="grid grid-cols-[52px_1fr_60px_88px_32px] items-center gap-1.5 px-0.5 text-[11px] font-extrabold tracking-wide text-muted-foreground uppercase sm:grid-cols-[64px_1fr_72px_110px_36px] sm:gap-2">
              <span>Size</span>
              <span>Colour</span>
              <span>Stock</span>
              <span>Price Ks</span>
              <span />
            </div>
            {variants.map((v, i) => (
              <Fragment key={v.id ?? `new-${i}`}>
                <div className="grid grid-cols-[52px_1fr_60px_88px_32px] items-center gap-1.5 sm:grid-cols-[64px_1fr_72px_110px_36px] sm:gap-2">
                  <Input
                    value={v.size}
                    onChange={(e) =>
                      updateVariant(i, { size: e.target.value })
                    }
                    placeholder="M"
                    aria-label={`Variant ${i + 1} size`}
                    className="h-9 rounded-lg px-2"
                  />
                  <Input
                    value={v.color}
                    onChange={(e) =>
                      updateVariant(i, { color: e.target.value })
                    }
                    placeholder="Black"
                    aria-label={`Variant ${i + 1} color`}
                    className="h-9 rounded-lg px-2"
                  />
                  <Input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={v.stock}
                    onChange={(e) =>
                      updateVariant(i, { stock: e.target.value })
                    }
                    placeholder="0"
                    aria-label={`Variant ${i + 1} stock`}
                    className="h-9 rounded-lg px-2"
                  />
                  <Input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={v.priceOverride}
                    onChange={(e) =>
                      updateVariant(i, { priceOverride: e.target.value })
                    }
                    placeholder="Optional"
                    aria-label={`Variant ${i + 1} price override (Ks, optional)`}
                    className="h-9 rounded-lg px-2"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9 w-8 rounded-lg px-0 text-destructive sm:w-9"
                    aria-label={`Remove variant ${i + 1}`}
                    title="Remove variant"
                    disabled={
                      variants.length <= 1 || uploadingVariant !== null
                    }
                    onClick={() =>
                      setVariants((rows) => rows.filter((_, j) => j !== i))
                    }
                  >
                    ✕
                  </Button>
                </div>
                {variantErrors(i).length > 0 && (
                  <p className="text-xs font-bold text-destructive">
                    {variantErrors(i).join(" · ")}
                  </p>
                )}
                {/* Per-variant photo: thumbnail + upload / remove. No photo
                    = the product photo is used on the storefront (with the
                    နမူနာ badge, DESIGN.md §17). */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {v.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={v.imageUrl}
                      alt={`Variant ${i + 1} photo preview`}
                      className="h-12 w-12 rounded-lg bg-cream object-contain p-1"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      No variant photo — product photo will be used
                    </span>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="rounded-lg"
                    disabled={uploadingVariant !== null}
                    onClick={() => {
                      variantUploadTargetRef.current = i;
                      variantFileInputRef.current?.click();
                    }}
                  >
                    {uploadingVariant === i
                      ? "Uploading…"
                      : v.imageUrl
                        ? "Change photo"
                        : "Upload photo"}
                  </Button>
                  {v.imageUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="rounded-lg text-destructive"
                      disabled={uploadingVariant !== null}
                      onClick={() => updateVariant(i, { imageUrl: null })}
                    >
                      Remove photo
                    </Button>
                  )}
                  {onMainPhotoChange && (
                    <span className="text-xs text-muted-foreground">
                      Variant photo saves with Save changes
                    </span>
                  )}
                </div>
              </Fragment>
            ))}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="w-full rounded-lg border-dashed"
            disabled={uploadingVariant !== null}
            onClick={() => setVariants((rows) => [...rows, emptyRow()])}
          >
            + Add variant
          </Button>
          {/* Shared by all variant rows — the target row is set when its
              Upload button is clicked (see variantUploadTargetRef). */}
          <input
            ref={variantFileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              handleVariantImageSelect(e.target.files?.[0]);
              // Reset so the same file can be picked again.
              e.target.value = "";
            }}
          />
        </FormSection>

        <FormSection
          title="Description"
          hint={description.trim() ? undefined : "Optional"}
          open={openSections.description}
          onToggle={() => toggleSection("description")}
        >
          <div>
            <label htmlFor={`${idPrefix}description`} className="sr-only">
              Description
            </label>
            <textarea
              id={`${idPrefix}description`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description for the product page"
              rows={3}
              className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs font-bold text-destructive">
                {fieldErrors.description}
              </p>
            )}
          </div>
        </FormSection>
      </div>

      {/* Sticky footer — Cancel + Save always visible, never scrolled
          away. The form-level error sits right above the buttons so a
          failed save is seen where the tap happened. */}
      <div className="border-t border-ink/10 bg-white px-3.5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {error && (
          <p className="mb-2 text-sm font-bold text-destructive">{error}</p>
        )}
        <div className="flex gap-2.5">
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={requestClose}
              className="h-11 flex-1 rounded-lg"
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            type="submit"
            variant="accent"
            disabled={
              submitting ||
              uploading ||
              removingBg !== null ||
              uploadingVariant !== null ||
              uploadingGallery
            }
            className="h-11 flex-[1.6] rounded-lg"
          >
            {submitting ? busyLabel : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

/** One accordion section card in the drawer form. */
function FormSection({
  title,
  hint,
  open,
  onToggle,
  children,
}: {
  title: string;
  hint?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-ink/10 bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2.5 px-4 py-3 text-left"
      >
        <span className="font-display text-[16.5px] font-bold">{title}</span>
        <span className="flex items-center gap-2">
          {hint && (
            <span className="text-[12.5px] font-bold text-muted-foreground">
              {hint}
            </span>
          )}
          <span
            aria-hidden
            className={`text-sm text-muted-foreground transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          >
            ▾
          </span>
        </span>
      </button>
      {open && (
        <div className="space-y-3.5 border-t border-ink/10 px-4 pt-3 pb-4">
          {children}
        </div>
      )}
    </section>
  );
}
