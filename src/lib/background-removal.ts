/**
 * Free client-side background removal for admin product photos
 * (2026-12-19): ORMBG (onnx-community/ormbg-ONNX, Apache-2.0 — Kaung
 * chose it over @imgly/background-removal's AGPL-3.0) run through
 * Transformers.js.
 *
 * - Runs entirely in the admin's browser — no server, no API key,
 *   no per-image cost. The q8 model (~42 MB) downloads from
 *   Hugging Face on first use and is browser-cached after that, so
 *   the first removal needs internet and takes a while; later ones
 *   are faster. The photo itself never leaves the device until the
 *   normal upload.
 * - WASM device only, deliberately: WebGPU has a reported
 *   MaxPool ceil_mode failure on this model.
 * - The library is loaded with a dynamic import inside this
 *   function, so it is NOT in the shop's initial bundle — only an
 *   admin who clicks "Remove background" ever downloads it. The
 *   loaded pipeline is cached for repeat removals in the session.
 * - Result is a transparent PNG File, which then goes through the
 *   existing resize + upload flow (src/lib/image-resize.ts keeps
 *   transparency as WebP-with-alpha/PNG within the 5 MB limit).
 * - Throws on any failure; the caller falls back to uploading the
 *   original photo, so a failed removal never blocks the upload.
 */

type Segmenter = (
  image: Blob,
) => Promise<{ toBlob: (type?: string) => Promise<Blob> }>;

let segmenterPromise: Promise<Segmenter> | null = null;

async function loadSegmenter(
  onProgress?: (percent: number) => void,
): Promise<Segmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const { pipeline } = await import("@huggingface/transformers");
      const segmenter = await pipeline(
        "background-removal",
        "onnx-community/ormbg-ONNX",
        {
          device: "wasm",
          dtype: "q8",
          progress_callback: (info: {
            status?: string;
            progress?: number;
          }) => {
            if (
              onProgress &&
              (info.status === "progress_total" ||
                info.status === "progress") &&
              typeof info.progress === "number"
            ) {
              onProgress(Math.min(100, Math.round(info.progress)));
            }
          },
        },
      );
      return segmenter as unknown as Segmenter;
    })();
    // A failed load (offline first use, CDN error) must not poison
    // the cache — the next click retries from scratch.
    segmenterPromise.catch(() => {
      segmenterPromise = null;
    });
  }
  return segmenterPromise;
}

export async function removeImageBackground(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<File> {
  const segmenter = await loadSegmenter(onProgress);
  onProgress?.(100);
  const result = await segmenter(file);
  const blob = await result.toBlob("image/png");
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}-no-bg.png`, { type: "image/png" });
}
