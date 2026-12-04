import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  MAX_PROOF_FILE_MB,
  PROOF_ACCEPTED_TYPES,
} from "@/lib/constants";

/**
 * POST /api/upload-proof — save a payment proof screenshot.
 * v1 storage is local files under public/uploads. TODO(storage):
 * production storage (S3/R2) is a later decision — local files do not
 * survive a Vercel redeploy, so proofs must move before launch.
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
  const safeName = `${randomUUID()}.${ext.replace(/[^a-z0-9]/g, "") || "jpg"}`;
  const dir = join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, safeName), buffer);
  return NextResponse.json({ url: `/uploads/${safeName}` });
}
