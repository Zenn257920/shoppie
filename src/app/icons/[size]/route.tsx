import { ImageResponse } from "next/og";

// App icons are generated at runtime (no binary icon files in the repo —
// the snapshot push to GitHub is UTF-8 text only). The mark is the footer
// wordmark "shoppie." stacked as "shop / pie." so it stays legible at
// favicon size, in DESIGN.md §22 tokens: paper bg, ink text, orange dot.
// Supported: /icons/48, /icons/180 (apple-touch), /icons/192,
// /icons/512, /icons/maskable-512 (extra padding for the maskable
// safe zone). Anything else is a 404.
const SIZES: Record<string, { px: number; maskable?: boolean }> = {
  "48": { px: 48 },
  "180": { px: 180 },
  "192": { px: 192 },
  "512": { px: 512 },
  "maskable-512": { px: 512, maskable: true },
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> },
) {
  const { size } = await params;
  const spec = SIZES[size];
  if (!spec) {
    return new Response("Not found", { status: 404 });
  }

  const { px, maskable } = spec;
  // Maskable icons get cropped to a circle/squircle by the OS, so the
  // wordmark shrinks into the centre safe zone (~80% of the canvas).
  const fontSize = Math.round(px * (maskable ? 0.24 : 0.31));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F4F3F0",
          color: "#17140F",
          fontSize,
          fontWeight: 800,
          letterSpacing: "-0.03em",
          lineHeight: 0.95,
        }}
      >
        <div style={{ display: "flex" }}>shop</div>
        <div style={{ display: "flex" }}>
          pie<span style={{ color: "#F35C29" }}>.</span>
        </div>
      </div>
    ),
    {
      width: px,
      height: px,
      headers: {
        "Cache-Control": "public, max-age=86400",
      },
    },
  );
}
