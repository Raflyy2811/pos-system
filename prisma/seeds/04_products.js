export const seedProducts = async (prisma, categories) => {
  const getCatId = (name) => categories.find((c) => c.name === name)?.id;

  const productsData = [
    // Makanan
    {
      sku: "MKN-001",
      name: "Nasi Goreng",
      price: 15000,
      costPrice: 8000,
      stock: 100,
      categoryId: getCatId("Makanan"),
    },
    {
      sku: "MKN-002",
      name: "Mie Goreng",
      price: 13000,
      costPrice: 7000,
      stock: 100,
      categoryId: getCatId("Makanan"),
    },
    {
      sku: "MKN-003",
      name: "Roti Tawar",
      price: 12000,
      costPrice: 8000,
      stock: 50,
      barcode: "8991234567890",
      categoryId: getCatId("Makanan"),
    },

    // Minuman
    {
      sku: "MNM-001",
      name: "Aqua 600ml",
      price: 4000,
      costPrice: 2500,
      stock: 200,
      barcode: "8996001300405",
      categoryId: getCatId("Minuman"),
    },
    {
      sku: "MNM-002",
      name: "Teh Botol Sosro",
      price: 5000,
      costPrice: 3000,
      stock: 150,
      barcode: "8996009100108",
      categoryId: getCatId("Minuman"),
    },
    {
      sku: "MNM-003",
      name: "Coca Cola 330ml",
      price: 7000,
      costPrice: 4500,
      stock: 100,
      categoryId: getCatId("Minuman"),
    },
    {
      sku: "MNM-004",
      name: "Kopi Kapal Api Sachet",
      price: 2500,
      costPrice: 1500,
      stock: 300,
      categoryId: getCatId("Minuman"),
    },

    // Snack
    {
      sku: "SNK-001",
      name: "Chitato 55gr",
      price: 10000,
      costPrice: 7000,
      stock: 80,
      categoryId: getCatId("Snack"),
    },
    {
      sku: "SNK-002",
      name: "Indomie Goreng",
      price: 3500,
      costPrice: 2200,
      stock: 200,
      barcode: "8991204100184",
      categoryId: getCatId("Snack"),
    },
    {
      sku: "SNK-003",
      name: "Tango Wafer",
      price: 5000,
      costPrice: 3200,
      stock: 100,
      categoryId: getCatId("Snack"),
    },

    // Sembako
    {
      sku: "SMB-001",
      name: "Beras 5kg",
      price: 75000,
      costPrice: 60000,
      stock: 30,
      unit: "kg",
      categoryId: getCatId("Sembako"),
    },
    {
      sku: "SMB-002",
      name: "Minyak Goreng 1L",
      price: 18000,
      costPrice: 14000,
      stock: 40,
      categoryId: getCatId("Sembako"),
    },
    {
      sku: "SMB-003",
      name: "Gula Pasir 1kg",
      price: 16000,
      costPrice: 12000,
      stock: 50,
      categoryId: getCatId("Sembako"),
    },

    // Kebersihan
    {
      sku: "KBR-001",
      name: "Sabun Lifebuoy",
      price: 5000,
      costPrice: 3200,
      stock: 60,
      categoryId: getCatId("Kebersihan"),
    },
    {
      sku: "KBR-002",
      name: "Sampo Sunsilk Sachet",
      price: 1500,
      costPrice: 900,
      stock: 200,
      categoryId: getCatId("Kebersihan"),
    },
  ];

  const products = [];

  for (const p of productsData) {
    const product = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        ...p,
        minStock: 10,
        unit: p.unit || "pcs",
        isActive: true,
      },
    });
    products.push(product);
  }

  return products;
};
