import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  MAX_PROOF_FILE_MB,
  PROOF_ACCEPTED_TYPES,
} from "@/lib/constants";
import { requireAdmin } from "@/lib/require-admin";

/**
 * POST /api/admin/upload-image — save a product photo (admin only).
 * Same rules as the payment-proof upload: JPG/PNG/WebP only, max 5 MB,
 * stored under public/uploads with a unique filename.
 * v1 storage is local files under public/uploads. TODO(storage):
 * production storage (S3/R2) is a later decision — local files do not
 * survive a Vercel redeploy, so product photos must move before launch.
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
  const safeName = `${randomUUID()}.${ext.replace(/[^a-z0-9]/g, "") || "jpg"}`;
  const dir = join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, safeName), buffer);
  return NextResponse.json({ url: `/uploads/${safeName}` });
}
