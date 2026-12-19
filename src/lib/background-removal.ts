/**
 * Free client-side background removal for admin product photos
 * (2026-12-19), via @imgly/background-removal.
 *
 * - Runs entirely in the admin's browser (ONNX model) — no server,
 *   no API key, no per-image cost. The model/resources download
 *   from IMG.LY's CDN on first use (~tens of MB, then browser-
 *   cached), so the first removal needs internet and takes a while;
 *   later ones are faster. The photo itself never leaves the device
 *   until the normal upload.
 * - The package is loaded with a dynamic import inside this
 *   function, so it is NOT in the shop's initial bundle — only an
 *   admin who clicks "Remove background" ever downloads it.
 * - Result is a transparent PNG File, which then goes through the
 *   existing resize + upload flow (src/lib/image-resize.ts keeps
 *   transparency as WebP-with-alpha/PNG within the 5 MB limit).
 * - Throws on any failure; the caller shows the error and keeps the
 *   previous photo — a failed removal never uploads anything.
 */
export async function removeImageBackground(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<File> {
  const { removeBackground } = await import("@imgly/background-removal");
  const blob = await removeBackground(file, {
    // isnet_quint8 is the smallest/fastest model — right for a phone
    // admin upload; quality is plenty for a flat product shot.
    model: "isnet_quint8",
    output: { format: "image/png" },
    progress: (_key, current, total) => {
      if (onProgress && total > 0) {
        onProgress(Math.min(100, Math.round((current / total) * 100)));
      }
    },
  });
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}-no-bg.png`, { type: "image/png" });
}
