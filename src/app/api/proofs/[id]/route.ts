import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { proofs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { requireAdminOrStaff } from "@/lib/require-admin";
import { readProof } from "@/lib/proof-storage";

/**
 * GET /api/proofs/[id] — stream one payment proof's image bytes.
 *
 * Only the proof's owner, an admin, or staff (proof verification is
 * the staff job, 2026-12-19) may see it. Anything
 * else — no session, another customer, a missing proof, a missing
 * file — is the same 404, so proof ids cannot be probed for
 * existence. The response is never shared-cached
 * (`Cache-Control: private, no-store`) and nothing about the proof
 * (path, bytes, owner) is logged. Viewing a proof never changes an
 * order: uploading a proof alone does not mark anything Paid.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sessionUser = await getCurrentUser().catch(() => null);
  if (!sessionUser) {
    return NextResponse.json(
      { error: "Please log in to view a payment proof" },
      { status: 401 },
    );
  }

  const [proof] = await db
    .select()
    .from(proofs)
    .where(eq(proofs.id, id))
    .limit(1);
  if (!proof) {
    return NextResponse.json({ error: "Proof not found" }, { status: 404 });
  }

  const isOwner = proof.userId === sessionUser.id;
  if (!isOwner) {
    const admin = await requireAdminOrStaff().catch(() => null);
    if (!admin) {
      return NextResponse.json({ error: "Proof not found" }, { status: 404 });
    }
  }

  const buffer = await readProof(proof.storageKey);
  if (!buffer) {
    return NextResponse.json({ error: "Proof not found" }, { status: 404 });
  }

  const ext =
    proof.contentType === "image/png"
      ? "png"
      : proof.contentType === "image/webp"
        ? "webp"
        : "jpg";
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": proof.contentType,
      // Private + no-store: no shared cache may keep a customer's
      // payment screenshot, and the browser must not keep it either.
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename="proof.${ext}"`,
    },
  });
}
