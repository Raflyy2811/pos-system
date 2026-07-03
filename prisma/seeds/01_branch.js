export const seedBranch = async (prisma) => {
  const branch = await prisma.branch.upsert({
    where: { id: "branch-main-001" },
    update: {},
    create: {
      id: "branch-main-001",
      name: "Toko Utama",
      address: "Jl. Contoh No. 1, Jakarta",
      phone: "021-12345678",
      isActive: true,
    },
  });

  return branch;
};
