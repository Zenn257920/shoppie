import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  orderItems,
  orders,
  productImages,
  products,
  variants,
} from "@/db/schema";
import { getProductById } from "@/lib/products";
import { productPatchSchema } from "@/lib/product-schema";
import { requireAdmin } from "@/lib/require-admin";

/**
 * PATCH /api/admin/products/[id] — edit a product + its variants (admin only).
 * The body is validated with the shared productPatchSchema (the partial
 * form of the product schema — same field rules, every field optional).
 * Product fields are updated only when present in the body. For variants:
 * rows with an id update the matching variant (must belong to this product),
 * rows without an id are inserted, and existing variants omitted from the
 * list are deleted — unless an order that still holds stock references
 * one (see hasActiveOrderReferences). Deleting is safe when every
 * referencing order is delivered or cancelled: order_items snapshots the
 * product name / size / color / price at checkout, so order history
 * never needs the variant row; a delivered order never touches stock
 * again, and a cancelled order's stock was already restored at cancel
 * time (src/lib/order-stock.ts). Gallery photos: when galleryImages is
 * present in the body it replaces the product's whole gallery (delete +
 * re-insert, sort_order = index); absent leaves the gallery unchanged.
 *
 * Changes run in one atomic Neon HTTP batch.
 */

/**
 * True when any order referencing one of these variants is still active —
 * i.e. its status is not "delivered" and not "cancelled". Active orders
 * (pending / confirmed / delivering) still hold the stock taken at
 * checkout, so their variants must stay until the order finishes.
 */
async function hasActiveOrderReferences(
  variantIds: string[],
): Promise<boolean> {
  if (variantIds.length === 0) return false;
  const refs = await db
    .select({ status: orders.status })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(inArray(orderItems.variantId, variantIds));
  return refs.some(
    (r) => r.status !== "delivered" && r.status !== "cancelled",
  );
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const product = await getProductById(id);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const parsed = productPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product data" },
      { status: 400 },
    );
  }
  const { name, description, basePrice, category, imageUrl, isSample } =
    parsed.data;

  // Variants — only when present in the body.
  let cleanVariants:
    | {
        id: string | null;
        size: string;
        color: string;
        stock: number;
        priceOverride: number | null;
        imageUrl: string | null;
      }[]
    | undefined;
  let variantIdsToDelete: string[] = [];
  if (parsed.data.variants !== undefined) {
    const existingIds = new Set(product.variants.map((v) => v.id));
    const seenIds = new Set<string>();
    cleanVariants = [];
    for (let i = 0; i < parsed.data.variants.length; i++) {
      const v = parsed.data.variants[i];
      let variantId: string | null = null;
      if (v.id !== undefined && v.id !== null) {
        if (!existingIds.has(v.id)) {
          return NextResponse.json(
            { error: `Variant ${i + 1}: unknown variant id` },
            { status: 400 },
          );
        }
        if (seenIds.has(v.id)) {
          return NextResponse.json(
            { error: `Variant ${i + 1}: duplicate variant id` },
            { status: 400 },
          );
        }
        seenIds.add(v.id);
        variantId = v.id;
      }
      cleanVariants.push({
        id: variantId,
        size: v.size,
        color: v.color,
        stock: v.stock,
        priceOverride: v.priceOverride ?? null,
        imageUrl: v.imageUrl ?? null,
      });
    }

    // Variants omitted from the list are removed — unless an order that
    // still holds stock references one, in which case the whole PATCH is
    // refused so the admin can set its stock to 0 instead.
    // (order_items.variant_id has no ON DELETE action, so the DB would
    // reject the delete anyway.)
    const omitted = product.variants.filter((v) => !seenIds.has(v.id));
    if (omitted.length > 0) {
      const hasActive = await hasActiveOrderReferences(
        omitted.map((v) => v.id),
      );
      if (hasActive) {
        return NextResponse.json(
          {
            error:
              "A variant you removed is in an active order and can't be removed — set its stock to 0 instead",
          },
          { status: 400 },
        );
      }
      variantIdsToDelete = omitted.map((v) => v.id);
    }
  }

  // Collect the updates before running them in one atomic batch.
  const set: {
    name?: string;
    description?: string;
    basePrice?: number;
    category?: string;
    imageUrl?: string | null;
    isSample?: boolean;
  } = {};
  if (name !== undefined) set.name = name;
  if (description !== undefined) set.description = description;
  if (basePrice !== undefined) set.basePrice = basePrice;
  if (category !== undefined) set.category = category;
  if (imageUrl !== undefined) set.imageUrl = imageUrl;
  if (isSample !== undefined) set.isSample = isSample;
  const changes = [];
  if (Object.keys(set).length > 0) {
    changes.push(db.update(products).set(set).where(eq(products.id, id)));
  }
  if (cleanVariants !== undefined) {
    const now = new Date();
    for (const v of cleanVariants) {
      if (v.id) {
        changes.push(db
          .update(variants)
          .set({
            size: v.size,
            color: v.color,
            stock: v.stock,
            priceOverride: v.priceOverride,
            imageUrl: v.imageUrl,
          })
          .where(eq(variants.id, v.id)));
      } else {
        changes.push(db.insert(variants).values({
          id: randomUUID(),
          productId: id,
          size: v.size,
          color: v.color,
          stock: v.stock,
          priceOverride: v.priceOverride,
          imageUrl: v.imageUrl,
          createdAt: now,
        }));
      }
    }
    for (const variantId of variantIdsToDelete) {
      changes.push(db.delete(variants).where(eq(variants.id, variantId)));
    }
  }
  if (parsed.data.galleryImages !== undefined) {
    // Replace the whole gallery in the same atomic batch: delete the
    // existing rows, then insert the new list in admin-chosen order
    // (sort_order = index). An empty list just clears the gallery.
    changes.push(
      db.delete(productImages).where(eq(productImages.productId, id)),
    );
    if (parsed.data.galleryImages.length > 0) {
      const now = new Date();
      changes.push(
        db.insert(productImages).values(
          parsed.data.galleryImages.map((image, index) => ({
            id: randomUUID(),
            productId: id,
            url: image.url,
            sortOrder: index,
            createdAt: now,
          })),
        ),
      );
    }
  }
  if (changes.length > 0) {
    try {
      await db.batch([changes[0], ...changes.slice(1)]);
    } catch {
      // A DB failure (e.g. a constraint) must come back as JSON, not as
      // Next.js' empty 500 body — the admin form reads res.json() and
      // an empty body surfaces as "Unexpected end of JSON input".
      return NextResponse.json(
        { error: "Could not save the product — please try again" },
        { status: 500 },
      );
    }
    revalidateTag("admin-products");
    revalidateTag("shop-products");
  }

  const updated = await getProductById(id);
  return NextResponse.json(updated);
}

/**
 * DELETE /api/admin/products/[id] — delete a product (admin only).
 * Refused when an order that still holds stock references one of its
 * variants (see hasActiveOrderReferences — delivered / cancelled orders
 * don't block the delete). Otherwise the product is deleted and its
 * variants cascade (variants.product_id is ON DELETE CASCADE).
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  const { id } = await params;

  const product = await getProductById(id);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  const variantIds = product.variants.map((v) => v.id);
  if (await hasActiveOrderReferences(variantIds)) {
    return NextResponse.json(
      { error: "This product has active orders and can't be deleted" },
      { status: 400 },
    );
  }

  try {
    await db.delete(products).where(eq(products.id, id));
  } catch {
    // Same as PATCH above: a DB failure must come back as JSON.
    return NextResponse.json(
      { error: "Could not delete the product — please try again" },
      { status: 500 },
    );
  }
  revalidateTag("admin-products");
  revalidateTag("admin-dashboard");
  revalidateTag("shop-products");
  return NextResponse.json({ deleted: true });
}
