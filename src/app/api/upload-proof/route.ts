import { NextRequest, NextResponse } from "next/server";
import { MAX_PROOF_FILE_MB, PROOF_ACCEPTED_TYPES } from "@/lib/constants";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { proofs } from "@/db/schema";
import {
  detectImageType,
  ProofStorageUnavailableError,
  saveProof,
} from "@/lib/proof-storage";

/**
 * POST /api/upload-proof — save a payment proof screenshot, privately.
 *
 * - Session is checked FIRST, before the body is read: guests get 401
 *   and their upload is never even parsed.
 * - The proof is tied to the session user (proofs.user_id) at insert.
 * - The file must be a REAL JPG/PNG/WebP (magic bytes, not the
 *   declared MIME type or the client filename), max 5 MB, and the
 *   stored filename is server-generated (random UUID).
 * - Storage is PRIVATE only (src/lib/proof-storage.ts). When no
 *   private backend is configured the upload is rejected with 503 —
 *   there is NO public/uploads fallback for proofs.
 * - Returns { proofId } — never a public URL. The buyer passes the
 *   proofId to /api/checkout, which verifies ownership + single use.
 * - Nothing about the file (name, bytes, path) is ever logged.
 */
export async function POST(req: NextRequest) {
  const sessionUser = await getCurrentUser().catch(() => null);
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Please log in to upload a payment proof" },
      { status: 401 },
    );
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
  if (file.size > MAX_PROOF_FILE_MB * 1024 * 1024) {
    return NextResponse.json(
      { error: `File is too large (max ${MAX_PROOF_FILE_MB} MB)` },
      { status: 400 },
    );
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  // The bytes are the ground truth: a text file renamed to .jpg has a
  // JPEG MIME type but JPEG magic bytes it does not.
  const detected = detectImageType(buffer);
  if (!detected || !PROOF_ACCEPTED_TYPES.includes(detected)) {
    return NextResponse.json(
      { error: "Only JPG, PNG or WebP images are accepted" },
      { status: 400 },
    );
  }
  // When the client declared a real image type, it must match the
  // bytes — a mismatch is a spoof attempt. An empty/unknown declared
  // type is fine: the bytes decide.
  if (
    file.type &&
    PROOF_ACCEPTED_TYPES.includes(file.type) &&
    file.type !== detected
  ) {
    return NextResponse.json(
      { error: "Only JPG, PNG or WebP images are accepted" },
      { status: 400 },
    );
  }

  let saved: { storageKey: string };
  try {
    saved = await saveProof({ buffer, contentType: detected });
  } catch (err) {
    if (err instanceof ProofStorageUnavailableError) {
      return NextResponse.json(
        {
          error:
            "Payment proof upload is not available right now. Please try again later or choose Cash on Delivery.",
        },
        { status: 503 },
      );
    }
    throw err;
  }

  const [row] = await db
    .insert(proofs)
    .values({
      userId: sessionUser.id,
      storageKey: saved.storageKey,
      contentType: detected,
      sizeBytes: buffer.length,
    })
    .returning({ id: proofs.id });
  return NextResponse.json({ proofId: row.id }, { status: 201 });
}
