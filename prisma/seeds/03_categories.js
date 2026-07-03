export const seedCategories = async (prisma) => {
  const categoriesData = [
    { id: "cat-001", name: "Makanan", color: "#F59E0B", icon: "🍔" },
    { id: "cat-002", name: "Minuman", color: "#3B82F6", icon: "🥤" },
    { id: "cat-003", name: "Snack", color: "#EF4444", icon: "🍿" },
    { id: "cat-004", name: "Rokok", color: "#6B7280", icon: "🚬" },
    { id: "cat-005", name: "Kebersihan", color: "#10B981", icon: "🧴" },
    { id: "cat-006", name: "Sembako", color: "#8B5CF6", icon: "🛒" },
    { id: "cat-007", name: "Lainnya", color: "#6366F1", icon: "📦" },
  ];

  const categories = [];

  for (const cat of categoriesData) {
    const category = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    categories.push(category);
  }

  return categories;
};
