import { prisma } from "../config/db.js";

export const projectsRepository = {
  async create(data) {
    return prisma.project.create({
      data: {
        userId: data.userId,
        title: data.title,
        clientName: data.clientName ?? null,
        ...(data.source && {
          sources: {
            create: {
              type: "PASTED",
              body: data.source.body,
              subject: data.source.subject ?? null,
              sender: data.source.sender ?? null,
            },
          },
        }),
      },
    });
  },
  async findById(id) {
    return prisma.project.findUnique({ where: { id } });
  },
  async listByUserId(userId, { status, search, page = 1, limit = 20 }) {
    const term = search?.trim();
    const where = {
      userId,
      ...(status && { status }),
      ...(term && {
        OR: [
          { title: { contains: term, mode: "insensitive" } },
          { clientName: { contains: term, mode: "insensitive" } },
        ],
      }),
    };
    const [rows, total, totalProjects, needsAttention, readyForBrief] =
      await prisma.$transaction([
        prisma.project.findMany({
          where,
          skip: (page - 1) * limit,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            sources: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: {
                sender: true,
                subject: true,
              },
            },
          },
        }),
        prisma.project.count({ where }),
        prisma.project.count({ where: { userId } }),
        prisma.project.count({
          where: { userId, analyses: { none: { status: "DONE" } } },
        }),
        prisma.project.count({
          where: { userId, analyses: { some: { status: "DONE" } } },
        }),
      ]);
    const data = rows.map(({ sources, ...project }) => ({
      ...project,
      clientEmail: sources[0]?.sender ?? null,
      originalSubject: sources[0]?.subject ?? null,
    }));
    return {
      data,
      total,
      stats: { totalProjects, needsAttention, readyForBrief },
    };
  },
  async update(id, data) {
    try {
      return await prisma.project.update({ where: { id }, data });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async deleteById(id) {
    try {
      return await prisma.project.delete({ where: { id } });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async listByUserIdAll(userId) {
    return prisma.project.findMany({ where: { userId } });
  },
};
