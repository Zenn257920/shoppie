import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  MAX_PROOF_FILE_MB,
  PROOF_ACCEPTED_TYPES,
} from "@/lib/constants";
import { isBlobConfigured, uploadToBlob } from "@/lib/blob-storage";
import { requireAdmin } from "@/lib/require-admin";

/**
 * POST /api/admin/upload-image — save a product photo (admin only).
 * Same rules as the payment-proof upload: JPG/PNG/WebP only, max 5 MB.
 * Storage: Vercel Blob when configured (production), otherwise local
 * files under public/uploads (dev fallback — Vercel's filesystem is
 * read-only, so the fallback never works in production).
 * Per DESIGN.md §9 the photo should be a transparent PNG (background
 * removed, 800x1000) so it blends with the pastel product card.
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file attached" }, { status: 400 });
  }
  if (!PROOF_ACCEPTED_TYPES.includes(file.type)) {
    return NextResponse.json(
      {
        error:
          "Only JPG, PNG or WebP images are accepted — HEIC photos need converting to JPG first",
      },
      { status: 400 },
    );
  }
  if (file.size > MAX_PROOF_FILE_MB * 1024 * 1024) {
    return NextResponse.json(
      { error: `File is too large (max ${MAX_PROOF_FILE_MB} MB)` },
      { status: 400 },
    );
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const safeExt = ext.replace(/[^a-z0-9]/g, "") || "jpg";
  const fileName = `${randomUUID()}.${safeExt}`;
  const key = `products/${fileName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  // Storage failures must come back as JSON with a readable message —
  // an unhandled throw returns Next's HTML 500 page, the admin form's
  // res.json() then throws a cryptic parse error, and the photo
  // preview silently reverts to the previous photo.
  try {
    if (isBlobConfigured()) {
      const url = await uploadToBlob({
        key,
        body: buffer,
        contentType: file.type,
      });
      return NextResponse.json({ url });
    }

    console.warn(
      "[upload-image] Vercel Blob is not configured — saving to public/uploads (dev fallback only)",
    );
    const dir = join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, fileName), buffer);
    return NextResponse.json({ url: `/uploads/${fileName}` });
  } catch (e) {
    console.error("[upload-image] storage failed", e);
    return NextResponse.json(
      { error: "Photo storage failed — please try uploading again" },
      { status: 500 },
    );
  }
}
