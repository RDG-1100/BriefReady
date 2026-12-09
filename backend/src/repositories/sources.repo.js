import { prisma } from "../config/db.js";

export const sourcesRepository = {
  async create(data) {
    try {
      return await prisma.source.create({
        data: {
          projectId: data.projectId,
          type: data.type,
          body: data.body,
          subject: data.subject ?? null,
          sender: data.sender ?? null,
          receivedAt: data.receivedAt ?? null,
          gmailMessageId: data.gmailMessageId ?? null,
        },
      });
    } catch (error) {
      if (error?.code === "P2002") return null;
      throw error;
    }
  },
  async findById(id) {
    return prisma.source.findUnique({ where: { id } });
  },
  async listByProjectId(projectId) {
    return prisma.source.findMany({
      where: { projectId },
      orderBy: { createdAt: "asc" },
    });
  },
  async findByProjectAndGmailId(projectId, gmailMessageId) {
    if (!gmailMessageId) return null;
    return prisma.source.findUnique({
      where: { projectId_gmailMessageId: { projectId, gmailMessageId } },
    });
  },
  async deleteById(id) {
    try {
      return await prisma.source.delete({ where: { id } });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async deleteByProjectId(projectId) {
    return prisma.$transaction(async (tx) => {
      const deleted = await tx.source.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
      });
      if (deleted.length) {
        await tx.source.deleteMany({ where: { projectId } });
      }
      return deleted;
    });
  },
};
