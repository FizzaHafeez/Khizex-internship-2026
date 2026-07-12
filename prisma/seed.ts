import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const img = (id: string): string =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`;

async function main(): Promise<void> {
  const adminPass = await bcrypt.hash("Admin!2345", 12);
  await prisma.user.upsert({
    where: { email: "admin@verdura.test" },
    update: {},
    create: { email: "admin@verdura.test", name: "Store Admin", passwordHash: adminPass, role: "ADMIN" },
  });

  const cats: Array<{ slug: string; name: string; children: Array<{ slug: string; name: string }> }> = [
    { slug: "fruits-vegetables", name: "Fruits & Vegetables", children: [{ slug: "fruits", name: "Fruits" }, { slug: "vegetables", name: "Vegetables" }] },
    { slug: "dairy", name: "Dairy & Eggs", children: [] },
    { slug: "bakery", name: "Bakery", children: [] },
    { slug: "beverages", name: "Beverages", children: [] },
    { slug: "household", name: "Household", children: [] },
  ];

  const catIds = new Map<string, string>();
  for (const c of cats) {
    const parent = await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: { slug: c.slug, name: c.name } });
    catIds.set(c.slug, parent.id);
    for (const ch of c.children) {
      const child = await prisma.category.upsert({
        where: { slug: ch.slug },
        update: {},
        create: { slug: ch.slug, name: ch.name, parentId: parent.id },
      });
      catIds.set(ch.slug, child.id);
    }
  }

  const cat = (slug: string): string => {
    const id = catIds.get(slug);
    if (!id) throw new Error(`missing category ${slug}`);
    return id;
  };

  const products = [
    { slug: "hass-avocado", name: "Hass Avocado", description: "Creamy, ripe-and-ready Hass avocados, hand graded.", imageUrl: img("photo-1523049673857-eb18f1d7b578"), priceCents: 189, unit: "each", stock: 40, lowStockAt: 8, popularity: 98, categoryId: cat("fruits"), nutrition: "Per 100g: 160 kcal, 15g fat, 2g protein" },
    { slug: "organic-bananas", name: "Organic Bananas", description: "Fairtrade organic bananas, naturally ripened.", imageUrl: img("photo-1571771894821-ce9b6c11b08e"), priceCents: 129, unit: "kg", stock: 120, lowStockAt: 15, popularity: 95, categoryId: cat("fruits"), nutrition: "Per 100g: 89 kcal, 23g carbs, 1.1g protein" },
    { slug: "strawberries-punnet", name: "Strawberries", description: "Sweet seasonal strawberries in a 400g punnet.", imageUrl: img("photo-1464965911861-746a04b4bca6"), priceCents: 349, unit: "pack", stock: 24, lowStockAt: 6, popularity: 90, categoryId: cat("fruits") },
    { slug: "baby-spinach", name: "Baby Spinach", description: "Tender washed baby spinach leaves, 250g bag.", imageUrl: img("photo-1576045057995-568f588f82fb"), priceCents: 219, unit: "pack", stock: 35, lowStockAt: 8, popularity: 70, categoryId: cat("vegetables") },
    { slug: "vine-tomatoes", name: "Vine Tomatoes", description: "Fragrant tomatoes ripened on the vine.", imageUrl: img("photo-1592924357228-91a4daadcfea"), priceCents: 299, unit: "kg", stock: 60, lowStockAt: 10, popularity: 82, categoryId: cat("vegetables") },
    { slug: "heritage-carrots", name: "Heritage Carrots", description: "Rainbow heritage carrots, earthy and sweet.", imageUrl: img("photo-1598170845058-32b9d6a5da37"), priceCents: 179, unit: "kg", stock: 55, lowStockAt: 10, popularity: 60, categoryId: cat("vegetables") },
    { slug: "whole-milk-2l", name: "Whole Milk 2L", description: "Fresh pasteurised whole milk from grass-fed herds.", imageUrl: img("photo-1550583724-b2692b85b150"), priceCents: 249, unit: "litre", stock: 80, lowStockAt: 12, popularity: 92, categoryId: cat("dairy") },
    { slug: "free-range-eggs", name: "Free-Range Eggs", description: "A dozen large free-range eggs.", imageUrl: img("photo-1582722872445-44dc5f7e3c8f"), priceCents: 399, unit: "dozen", stock: 45, lowStockAt: 10, popularity: 88, categoryId: cat("dairy") },
    { slug: "greek-yogurt", name: "Greek Yogurt 1kg", description: "Thick strained Greek yogurt, 5% fat.", imageUrl: img("photo-1488477181946-6428a0291777"), priceCents: 449, unit: "pack", stock: 30, lowStockAt: 6, popularity: 75, categoryId: cat("dairy") },
    { slug: "sourdough-loaf", name: "Sourdough Loaf", description: "Slow-fermented sourdough, baked this morning.", imageUrl: img("photo-1585478259715-876acc5be8eb"), priceCents: 479, unit: "each", stock: 18, lowStockAt: 5, popularity: 85, categoryId: cat("bakery") },
    { slug: "butter-croissants", name: "Butter Croissants", description: "All-butter croissants, pack of four.", imageUrl: img("photo-1555507036-ab1f4038808a"), priceCents: 399, unit: "pack", stock: 22, lowStockAt: 6, popularity: 78, categoryId: cat("bakery") },
    { slug: "cold-brew-coffee", name: "Cold Brew Coffee 1L", description: "Single-origin cold brew, smooth and low-acid.", imageUrl: img("photo-1517701550927-30cf4ba1dba5"), priceCents: 549, unit: "litre", stock: 26, lowStockAt: 6, popularity: 72, categoryId: cat("beverages") },
    { slug: "sparkling-water-6", name: "Sparkling Water 6-pack", description: "Naturally carbonated mineral water, 6 x 500ml.", imageUrl: img("photo-1560023907-5f339617ea30"), priceCents: 329, unit: "pack", stock: 70, lowStockAt: 12, popularity: 55, categoryId: cat("beverages") },
    { slug: "fresh-orange-juice", name: "Fresh Orange Juice 1L", description: "Cold-pressed oranges, nothing else.", imageUrl: img("photo-1600271886742-f049cd451bba"), priceCents: 429, unit: "litre", stock: 3, lowStockAt: 5, popularity: 89, categoryId: cat("beverages") },
    { slug: "dish-soap-lemon", name: "Lemon Dish Soap", description: "Plant-based washing-up liquid, 500ml.", imageUrl: img("photo-1585421514738-01798e348b17"), priceCents: 259, unit: "each", stock: 50, lowStockAt: 10, popularity: 40, categoryId: cat("household") },
    { slug: "paper-towels-4", name: "Paper Towels 4-roll", description: "Recycled-fibre kitchen roll, 4 pack.", imageUrl: img("photo-1583947215259-38e31be8751f"), priceCents: 499, unit: "pack", stock: 2, lowStockAt: 4, popularity: 50, categoryId: cat("household") },
  ];

  for (const p of products) {
    await prisma.product.upsert({ where: { slug: p.slug }, update: { stock: p.stock }, create: p });
  }

  console.log("Seeded: admin@verdura.test / Admin!2345, categories, 16 products.");
}

main().finally(() => prisma.$disconnect());
