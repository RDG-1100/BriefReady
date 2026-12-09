import { prisma } from "../config/db.js";

export const usersRepository = {
  async create(data) {
    return prisma.user.create({
      data: {
        ...(data.id && { id: data.id }),
        clerkId: data.clerkId,
        email: data.email,
        name: data.name ?? null,
      },
    });
  },
  async findById(id) {
    return prisma.user.findUnique({ where: { id } });
  },
  async findByClerkId(clerkId) {
    return prisma.user.findUnique({ where: { clerkId } });
  },
  async findOrCreate(data) {
    return prisma.user.upsert({
      where: { clerkId: data.clerkId },
      update: {},
      create: {
        ...(data.id && { id: data.id }),
        clerkId: data.clerkId,
        email: data.email,
        name: data.name ?? null,
      },
    });
  },
  async deleteById(id) {
    try {
      return await prisma.user.delete({ where: { id } });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
};
