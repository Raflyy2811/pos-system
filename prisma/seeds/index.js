import { PrismaClient } from "@prisma/client";
import { seedBranch } from "./01_branch.js";
import { seedUsers } from "./02_users.js";
import { seedCategories } from "./03_categories.js";
import { seedProducts } from "./04_products.js";

const prisma = new PrismaClient();

const main = async () => {
  console.log("🌱 Starting seed...\n");

  const branch = await seedBranch(prisma);
  console.log(`✅ Branch: ${branch.name}`);

  const users = await seedUsers(prisma, branch.id);
  console.log(`✅ Users: ${users.length} user dibuat`);

  const categories = await seedCategories(prisma);
  console.log(`✅ Categories: ${categories.length} kategori dibuat`);

  const products = await seedProducts(prisma, categories);
  console.log(`✅ Products: ${products.length} produk dibuat`);

  console.log("\n🎉 Seed selesai!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("Login credentials:");
  console.log("  Owner    → username: owner    | password: owner123");
  console.log("  Manager  → username: manager  | password: manager123");
  console.log("  Kasir    → username: kasir1   | password: kasir123");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
};

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
