import bcrypt from "bcryptjs";

export const seedUsers = async (prisma, branchId) => {
  const rounds = 12;

  const usersData = [
    {
      id: "user-owner-001",
      name: "Admin Owner",
      username: "owner",
      email: "owner@pos.com",
      password: "owner123",
      role: "OWNER",
    },
    {
      id: "user-manager-001",
      name: "Manager Toko",
      username: "manager",
      email: "manager@pos.com",
      password: "manager123",
      role: "MANAGER",
    },
    {
      id: "user-cashier-001",
      name: "Kasir Satu",
      username: "kasir1",
      email: "kasir1@pos.com",
      password: "kasir123",
      role: "CASHIER",
    },
  ];

  const users = [];

  for (const userData of usersData) {
    const passwordHash = await bcrypt.hash(userData.password, rounds);

    const user = await prisma.user.upsert({
      where: { username: userData.username },
      update: {},
      create: {
        id: userData.id,
        name: userData.name,
        username: userData.username,
        email: userData.email,
        passwordHash,
        role: userData.role,
        branchId,
        isActive: true,
      },
    });

    users.push(user);
  }

  return users;
};
