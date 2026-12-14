/**
 * Client-side product-photo resize/compress, run in the browser before
 * POST /api/admin/upload-image (Batch 1, item 4).
 *
 * Why: phone photos are often 3000–4000px and several MB, but the shop
 * never displays a product photo wider than ~800px, and the server
 * rejects files over 5 MB. Shrinking in the browser makes uploads
 * faster, saves Blob storage, and lets an over-5 MB phone photo upload
 * instead of failing. The server route is unchanged — same accepted
 * types (JPG/PNG/WebP), same 5 MB limit, same error messages.
 *
 * Rules:
 * - Longest side capped at 1600px (aspect ratio kept, never upscaled).
 * - Opaque images re-encode as JPEG, quality 0.85 (an opaque PNG/WebP
 *   becomes a much smaller JPEG).
 * - Images WITH transparency stay PNG (resized only) — product photos
 *   are background-removed transparent PNGs that sit on the pastel
 *   card (DESIGN.md §9), and JPEG would flatten them onto a solid
 *   background. Transparency is detected by sampling the alpha channel
 *   of the drawn canvas.
 * - Already small (≤1600px and ≤1 MB) uploads as-is, untouched.
 * - Any failure (undecodable file, no canvas, encode error) returns
 *   the original file, so the server produces its usual error message
 *   exactly as before this util existed.
 */

/** Longest-side cap for uploaded product photos, in pixels. */
const MAX_DIMENSION = 1600;
/** JPEG quality for re-encoded opaque photos. */
const JPEG_QUALITY = 0.85;
/** At or below this size (and within the dimension cap) a photo is
 * already reasonable and uploads untouched. */
const SMALL_ENOUGH_BYTES = 1024 * 1024; // 1 MB
/** The server's upload limit (MAX_PROOF_FILE_MB in constants.ts). Used
 * only to avoid returning a re-encode that would newly fail a limit
 * the original would have passed. */
const SERVER_LIMIT_BYTES = 5 * 1024 * 1024;

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Decode a File into something drawable, honouring EXIF orientation so
 * portrait phone photos don't end up sideways after the canvas redraw.
 * Returns the source plus a cleanup callback.
 */
async function decodeImage(
  file: File,
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Older browser without the options argument — retry plain.
      try {
        const bitmap = await createImageBitmap(file);
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close(),
        };
      } catch {
        // Fall through to the <img> path below.
      }
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/** True when any sampled pixel is not fully opaque. Scans the alpha
 * byte of every pixel of the (already downscaled, ≤1600px) canvas and
 * stops at the first transparent one — background-removed photos hit
 * it almost immediately, opaque photos scan at most ~2.6M pixels. */
function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const { data } = ctx.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Swap the file extension to match the re-encoded type. */
function renamedFile(blob: Blob, originalName: string, type: string): File {
  const ext =
    type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const base = originalName.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}.${ext}`, { type });
}

/**
 * Return the file to upload: the original when it is already small or
 * anything goes wrong, otherwise a resized/re-encoded copy. Never
 * throws — upload errors stay the server's job, with its messages.
 */
export async function resizeImageForUpload(file: File): Promise<File> {
  // Not an accepted type: let the server reject it with its message.
  if (!ACCEPTED_TYPES.includes(file.type)) return file;

  let decoded: Awaited<ReturnType<typeof decodeImage>>;
  try {
    decoded = await decodeImage(file);
  } catch {
    return file;
  }

  try {
    const { source, width, height } = decoded;
    if (width === 0 || height === 0) return file;

    const longest = Math.max(width, height);
    const needsResize = longest > MAX_DIMENSION;
    if (!needsResize && file.size <= SMALL_ENOUGH_BYTES) return file;

    const scale = needsResize ? MAX_DIMENSION / longest : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    // Only PNG/WebP can carry transparency; JPEG never does, so skip
    // the alpha scan for it.
    const transparent =
      file.type !== "image/jpeg" &&
      hasTransparency(ctx, targetWidth, targetHeight);

    if (transparent) {
      // A transparent PNG of photographic content at 1600px easily
      // exceeds the server's 5 MB limit (canvas PNG has no quality
      // knob) — the upload then fails and the form keeps showing the
      // previous photo, which reads as "whatever I upload, the old
      // photo stays" (Kaung, 2026-12-14). So: try WebP-with-alpha
      // first (much smaller, transparency kept), then step the
      // dimension down until the result fits the server limit.
      const attempts: { w: number; h: number }[] = [
        { w: targetWidth, h: targetHeight },
      ];
      for (const cap of [1200, 1000, 800]) {
        if (longest > cap) {
          const s = cap / longest;
          attempts.push({
            w: Math.max(1, Math.round(width * s)),
            h: Math.max(1, Math.round(height * s)),
          });
        }
      }
      let smallest: { blob: Blob; type: string } | null = null;
      for (const attempt of attempts) {
        const c = document.createElement("canvas");
        c.width = attempt.w;
        c.height = attempt.h;
        const cctx = c.getContext("2d");
        if (!cctx) break;
        cctx.drawImage(source, 0, 0, attempt.w, attempt.h);
        for (const [type, quality] of [
          ["image/webp", 0.9],
          ["image/png", undefined],
        ] as const) {
          const blob = await canvasToBlob(c, type, quality);
          // canvas.toBlob silently falls back to PNG when the type is
          // unsupported — trust blob.type, not the requested type.
          if (!blob) continue;
          if (!smallest || blob.size < smallest.blob.size) {
            smallest = { blob, type: blob.type };
          }
          if (blob.size <= SERVER_LIMIT_BYTES) {
            return renamedFile(blob, file.name, blob.type);
          }
        }
      }
      // Nothing fit (extreme noise image): return the smallest
      // attempt rather than the multi-MB original — it has the best
      // chance, and the server error stays honest if it still fails.
      if (smallest) return renamedFile(smallest.blob, file.name, smallest.type);
      return file;
    }

    const outputType = "image/jpeg";
    const blob = await canvasToBlob(canvas, outputType, JPEG_QUALITY);
    if (!blob) return file;

    // Never make things worse: if the re-encode is not smaller than
    // the original, keep the original — unless the dimensions were
    // actually reduced and the result still fits the server limit
    // (the 1600px cap is the point, even at a similar byte size).
    if (blob.size >= file.size) {
      const cappedAndFits =
        needsResize && blob.size <= SERVER_LIMIT_BYTES;
      if (!cappedAndFits) return file;
    }
    // A re-encode must not push a previously-acceptable file over the
    // server's 5 MB limit (possible for a huge transparent PNG that
    // only shrank in dimensions).
    if (blob.size > SERVER_LIMIT_BYTES && file.size <= SERVER_LIMIT_BYTES) {
      return file;
    }

    return renamedFile(blob, file.name, outputType);
  } catch {
    return file;
  } finally {
    decoded.cleanup();
  }
}
