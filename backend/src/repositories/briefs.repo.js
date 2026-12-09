import { prisma } from "../config/db.js";

export const briefsRepository = {
  async create(data) {
    try {
      return await prisma.brief.create({
        data: {
          projectId: data.projectId,
          analysisId: data.analysisId,
          title: data.title,
          content: data.content,
        },
      });
    } catch (error) {
      if (error?.code === "P2002") return null;
      throw error;
    }
  },
  async findById(id) {
    return prisma.brief.findUnique({ where: { id } });
  },
  async findByProjectId(projectId) {
    return prisma.brief.findUnique({ where: { projectId } });
  },
  async update(id, data) {
    try {
      return await prisma.brief.update({ where: { id }, data });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async createChecklistItem(data) {
    return prisma.checklistItem.create({
      data: {
        briefId: data.briefId,
        text: data.text,
        done: data.done ?? false,
        position: data.position,
      },
    });
  },
  async findChecklistItemById(id) {
    return prisma.checklistItem.findUnique({ where: { id } });
  },
  async listChecklistItems(briefId) {
    return prisma.checklistItem.findMany({
      where: { briefId },
      orderBy: { position: "asc" },
    });
  },
  async updateChecklistItem(id, data) {
    try {
      return await prisma.checklistItem.update({ where: { id }, data });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async deleteChecklistItem(id) {
    try {
      return await prisma.checklistItem.delete({ where: { id } });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async deleteById(id) {
    try {
      return await prisma.brief.delete({ where: { id } });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async deleteByProjectId(projectId) {
    try {
      return await prisma.brief.delete({ where: { projectId } });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
};
