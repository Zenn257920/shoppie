import { put } from "@vercel/blob";

// Vercel Blob storage for uploads (product photos + payment proof).
// Env var (see .env.example): BLOB_READ_WRITE_TOKEN — Vercel sets it
// automatically when a Blob store is linked to the project, so there is
// nothing to copy by hand. When it is missing, isBlobConfigured() is
// false and the upload routes fall back to local public/uploads (dev
// only — Vercel's filesystem is read-only, so the fallback never works
// in production).
// Why Blob and not Cloudflare R2: R2 activation demands a payment card
// on file and Kaung has none; Blob on the Vercel Hobby plan is free
// (1 GB storage) with no card, and over the cap it just pauses.
// The token is never logged.

export function isBlobConfigured(): boolean {
  return (process.env.BLOB_READ_WRITE_TOKEN ?? "").trim() !== "";
}

export async function uploadToBlob({
  key,
  body,
  contentType,
}: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<string> {
  const blob = await put(key, body, {
    access: "public",
    contentType,
  });
  return blob.url;
}
