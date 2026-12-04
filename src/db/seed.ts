import { db } from "@/db";
import { products, variants } from "@/db/schema";

// Sample catalogue (clearly marked is_sample — the UI shows a "နမူနာ"
// badge). Real products replace these later; prices are samples in Ks.
const SAMPLE_PRODUCTS: {
  name: string;
  description: string;
  basePrice: number;
  category: string;
  variants: { size: string; color: string; stock: number }[];
}[] = [
  {
    name: "Men's Cotton T-Shirt",
    description: "Soft 100% cotton tee, regular fit.",
    basePrice: 12500,
    category: "men",
    variants: [
      { size: "S", color: "White", stock: 12 },
      { size: "M", color: "White", stock: 15 },
      { size: "L", color: "White", stock: 10 },
      { size: "M", color: "Black", stock: 8 },
      { size: "L", color: "Black", stock: 6 },
    ],
  },
  {
    name: "Women's Oversized T-Shirt",
    description: "Relaxed oversized fit, breathable cotton.",
    basePrice: 14000,
    category: "women",
    variants: [
      { size: "S", color: "Beige", stock: 10 },
      { size: "M", color: "Beige", stock: 12 },
      { size: "L", color: "Beige", stock: 8 },
      { size: "M", color: "Pink", stock: 9 },
    ],
  },
  {
    name: "Unisex Hoodie",
    description: "Warm fleece hoodie with front pocket.",
    basePrice: 28000,
    category: "unisex",
    variants: [
      { size: "M", color: "Grey", stock: 7 },
      { size: "L", color: "Grey", stock: 7 },
      { size: "XL", color: "Grey", stock: 5 },
      { size: "L", color: "Navy", stock: 6 },
    ],
  },
  {
    name: "Men's Slim Jeans",
    description: "Stretch denim, slim fit.",
    basePrice: 32000,
    category: "men",
    variants: [
      { size: "30", color: "Blue", stock: 6 },
      { size: "32", color: "Blue", stock: 8 },
      { size: "34", color: "Blue", stock: 5 },
      { size: "32", color: "Black", stock: 7 },
    ],
  },
  {
    name: "Women's Summer Dress",
    description: "Light flowy dress for hot days.",
    basePrice: 24500,
    category: "women",
    variants: [
      { size: "S", color: "Yellow", stock: 9 },
      { size: "M", color: "Yellow", stock: 11 },
      { size: "L", color: "Yellow", stock: 6 },
      { size: "M", color: "White", stock: 8 },
    ],
  },
  {
    name: "Kids Cartoon T-Shirt",
    description: "Soft cotton tee with a fun print.",
    basePrice: 9500,
    category: "kids",
    variants: [
      { size: "XS", color: "Red", stock: 10 },
      { size: "S", color: "Red", stock: 12 },
      { size: "M", color: "Red", stock: 8 },
      { size: "S", color: "Blue", stock: 9 },
    ],
  },
];

async function main() {
  const existing = await db.select({ id: products.id }).from(products).limit(1);
  if (existing.length > 0) {
    console.log("Products already exist — skipping seed.");
    return;
  }
  for (const p of SAMPLE_PRODUCTS) {
    const [row] = await db
      .insert(products)
      .values({
        name: p.name,
        description: p.description,
        basePrice: p.basePrice,
        category: p.category,
        isSample: true,
      })
      .returning();
    await db.insert(variants).values(
      p.variants.map((v) => ({
        productId: row.id,
        size: v.size,
        color: v.color,
        stock: v.stock,
      })),
    );
    console.log(`Seeded: ${p.name} (${p.variants.length} variants)`);
  }
  const variantCount = SAMPLE_PRODUCTS.reduce(
    (sum, p) => sum + p.variants.length,
    0,
  );
  console.log(
    `Done: ${SAMPLE_PRODUCTS.length} products, ${variantCount} variants.`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
