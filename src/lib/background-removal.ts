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
 * - Throws on any failure. The caller shows the error and uploads
 *   NOTHING (fixed 2026-12-19: it used to silently upload the
 *   original photo, so a failure looked like "bg removal doesn't
 *   work" — the photo arrived with its background still on).
 *
 * Why it felt broken on a phone (2026-12-19 debug):
 * - Inference ran on the main thread (Transformers.js defaults
 *   wasm.proxy=false): ~16 s single-threaded on a desktop VM for
 *   one 1024×1024 run, longer on a phone — the whole page froze
 *   with the button stuck at "100%" (progress hit 100 when the
 *   model finished DOWNLOADING, before inference even started).
 *   Fix: wasm.proxy=true (worker thread) + honest stage labels.
 * - The full-resolution phone photo (often 4000px+) was decoded
 *   into raw pixels and copied several times — heavy memory on a
 *   phone, for a model whose input is 1024×1024 anyway.
 *   Fix: downscale to ≤1024px (EXIF-aware) before inference.
 */

export type BgRemovalStage =
  | { stage: "downloading"; percent: number }
  | { stage: "removing" };

type Segmenter = (
  image: Blob,
) => Promise<{ toBlob: (type?: string) => Promise<Blob> }>;

/** The model input is 1024×1024; bigger only costs phone memory. */
const MAX_INPUT_DIMENSION = 1024;

let segmenterPromise: Promise<Segmenter> | null = null;

async function loadSegmenter(
  onStage?: (stage: BgRemovalStage) => void,
): Promise<Segmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const { pipeline, env } = await import("@huggingface/transformers");
      // Run WASM inference in a worker so the page stays alive
      // (Transformers.js defaults this to false = main thread).
      const wasm = (
        env as {
          backends?: { onnx?: { wasm?: { proxy?: boolean } } };
        }
      ).backends?.onnx?.wasm;
      if (wasm) wasm.proxy = true;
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
              onStage &&
              (info.status === "progress_total" ||
                info.status === "progress") &&
              typeof info.progress === "number"
            ) {
              onStage({
                stage: "downloading",
                percent: Math.min(100, Math.round(info.progress)),
              });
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

/**
 * Downscale to ≤1024px on the longest side, honouring EXIF
 * orientation (portrait phone photos). Returns the original file
 * when it is already small or anything goes wrong — inference
 * still runs, just heavier.
 */
async function downscaleForModel(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    }).catch(() => createImageBitmap(file));
    const longest = Math.max(bitmap.width, bitmap.height);
    if (longest <= MAX_INPUT_DIMENSION) {
      bitmap.close();
      return file;
    }
    const scale = MAX_INPUT_DIMENSION / longest;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

export async function removeImageBackground(
  file: File,
  onStage?: (stage: BgRemovalStage) => void,
): Promise<File> {
  const segmenter = await loadSegmenter(onStage);
  onStage?.({ stage: "removing" });
  const input = await downscaleForModel(file);
  let result: { toBlob: (type?: string) => Promise<Blob> };
  try {
    result = await segmenter(input);
  } catch (e) {
    // A crashed session (OOM, worker died) must not poison the
    // cache — the next click loads a fresh one.
    segmenterPromise = null;
    throw e;
  }
  const blob = await result.toBlob("image/png");
  if (!blob || blob.size === 0) {
    throw new Error("Background removal produced an empty image");
  }
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}-no-bg.png`, { type: "image/png" });
}
