import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  MAX_PROOF_FILE_MB,
  PROOF_ACCEPTED_TYPES,
} from "@/lib/constants";
import { isBlobConfigured, uploadToBlob } from "@/lib/blob-storage";

/**
 * POST /api/upload-proof — save a payment proof screenshot.
 * JPG/PNG/WebP only, max 5 MB. Storage: Vercel Blob when configured
 * (production), otherwise local files under public/uploads (dev
 * fallback — Vercel's filesystem is read-only, so the fallback never
 * works in production).
 */
export async function POST(req: NextRequest) {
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
      { error: "Only JPG, PNG or WebP images are accepted" },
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
  const key = `proofs/${fileName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isBlobConfigured()) {
    const url = await uploadToBlob({
      key,
      body: buffer,
      contentType: file.type,
    });
    return NextResponse.json({ url });
  }

  console.warn(
    "[upload-proof] Vercel Blob is not configured — saving to public/uploads (dev fallback only)",
  );
  const dir = join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, fileName), buffer);
  return NextResponse.json({ url: `/uploads/${fileName}` });
}
