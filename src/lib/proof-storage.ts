import { del, get, put } from "@vercel/blob";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Private storage for payment proofs (Fix 1, 2026-12-05).
 *
 * A proof is NEVER publicly readable. Two backends, chosen by env:
 *
 * 1. Vercel Blob, PRIVATE store — production. Env:
 *    PROOF_BLOB_READ_WRITE_TOKEN = read-write token of a Blob store
 *    created with access "private" (Storage tab → Create Database →
 *    Blob → access Private). The access value MUST match the store —
 *    Vercel rejects a private put to a public store, so the shop's
 *    existing PUBLIC store (BLOB_READ_WRITE_TOKEN, product photos)
 *    is deliberately NOT used here: a mismatch is a runtime error,
 *    never a silent public upload.
 * 2. Local private directory — dev / test only. Files go to
 *    `.data/proofs/` (NOT under public/, so Next.js never serves
 *    them) when VERCEL is unset. On Vercel (VERCEL=1) this backend
 *    is disabled — the filesystem is read-only there anyway.
 *
 * When neither backend is available the upload is REJECTED
 * (ProofStorageUnavailableError → 503). There is NO public/uploads
 * fallback for proofs — a proof that cannot be stored privately is
 * not stored at all. Product photos keep their own public storage
 * (src/lib/blob-storage.ts) and are unaffected.
 *
 * storageKey is opaque and backend-prefixed ("blob:…" / "local:…")
 * so a read always finds the backend the file was written to, even
 * if the configuration changes later. It is never a client filename
 * and never a public URL.
 */

export class ProofStorageUnavailableError extends Error {
  constructor() {
    super("Private proof storage is not configured");
    this.name = "ProofStorageUnavailableError";
  }
}

/** Dev/test only — the private dir under the project root. */
const PROOF_LOCAL_DIR =
  process.env.PROOF_STORAGE_DIR ?? join(".data", "proofs");

function proofBlobToken(): string {
  return (process.env.PROOF_BLOB_READ_WRITE_TOKEN ?? "").trim();
}

function blobEnabled(): boolean {
  return proofBlobToken() !== "";
}

function localDirEnabled(): boolean {
  return process.env.VERCEL !== "1";
}

/** True when at least one private backend can store a proof. */
export function isProofStorageConfigured(): boolean {
  return blobEnabled() || localDirEnabled();
}

/** Sniff the real image type from the file's magic bytes — the
 * declared MIME type and the client filename are both untrusted.
 * Returns null for anything that is not a real JPG/PNG/WebP. */
export function detectImageType(
  buffer: Buffer,
): "image/jpeg" | "image/png" | "image/webp" | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function extForContentType(contentType: string): string {
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  return "jpg";
}

/** Store a proof's bytes privately. Returns the opaque storage key
 * to save in the proofs row. The filename is server-generated
 * (random UUID) — the client filename is never used. */
export async function saveProof({
  buffer,
  contentType,
}: {
  buffer: Buffer;
  contentType: string;
}): Promise<{ storageKey: string }> {
  const ext = extForContentType(contentType);
  if (blobEnabled()) {
    const blob = await put(`proofs/${randomUUID()}.${ext}`, buffer, {
      access: "private",
      contentType,
      token: proofBlobToken(),
    });
    return { storageKey: `blob:${blob.pathname}` };
  }
  if (localDirEnabled()) {
    const dir = resolve(process.cwd(), PROOF_LOCAL_DIR);
    const fileName = `${randomUUID()}.${ext}`;
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, fileName), buffer);
    return { storageKey: `local:${fileName}` };
  }
  throw new ProofStorageUnavailableError();
}

/** Read a proof's bytes back by storage key. Null when the file is
 * gone (or the key is malformed) — the caller turns that into 404. */
export async function readProof(
  storageKey: string,
): Promise<Buffer | null> {
  if (storageKey.startsWith("blob:")) {
    if (!blobEnabled()) return null;
    const result = await get(storageKey.slice("blob:".length), {
      access: "private",
      token: proofBlobToken(),
    });
    if (!result?.stream) return null;
    const reader = result.stream.getReader();
    const chunks: Uint8Array[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    return Buffer.concat(chunks);
  }
  if (storageKey.startsWith("local:")) {
    if (!localDirEnabled()) return null;
    // basename() strips any ../ the key might contain — a stored key
    // can never escape the private dir.
    const file = join(
      resolve(process.cwd(), PROOF_LOCAL_DIR),
      basename(storageKey.slice("local:".length)),
    );
    try {
      return await readFile(file);
    } catch {
      return null;
    }
  }
  return null;
}

/** Delete a proof's bytes (cleanup / migration tooling). Never throws
 * for a missing file. */
export async function deleteProof(storageKey: string): Promise<void> {
  if (storageKey.startsWith("blob:")) {
    if (!blobEnabled()) return;
    await del(storageKey.slice("blob:".length), {
      token: proofBlobToken(),
    });
    return;
  }
  if (storageKey.startsWith("local:")) {
    if (!localDirEnabled()) return;
    const file = join(
      resolve(process.cwd(), PROOF_LOCAL_DIR),
      basename(storageKey.slice("local:".length)),
    );
    await rm(file, { force: true });
  }
}
