import { prisma } from "../config/db.js";

export const analysisRepository = {
  async create(data) {
    return prisma.analysis.create({
      data: {
        projectId: data.projectId,
      },
    });
  },
  async findById(id) {
    return prisma.analysis.findUnique({ where: { id } });
  },
  async listByProjectId(projectId) {
    return prisma.analysis.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });
  },
  async update(id, data) {
    try {
      return await prisma.analysis.update({ where: { id }, data });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async createRequirement(data) {
    return prisma.requirement.create({ data });
  },
  async listRequirements(analysisId, type) {
    return prisma.requirement.findMany({
      where: { analysisId, ...(type && { type }) },
      orderBy: { position: "asc" },
    });
  },
  async findRequirementById(id) {
    return prisma.requirement.findUnique({ where: { id } });
  },
  async createQuestion(data) {
    return prisma.question.create({ data });
  },
  async listQuestions(analysisId) {
    return prisma.question.findMany({
      where: { analysisId },
      orderBy: { position: "asc" },
    });
  },
  async findQuestionById(id) {
    return prisma.question.findUnique({ where: { id } });
  },
  async updateQuestion(id, data) {
    try {
      return await prisma.question.update({ where: { id }, data });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async deleteQuestion(id) {
    try {
      return await prisma.question.delete({ where: { id } });
    } catch (error) {
      if (error?.code === "P2025") return null;
      throw error;
    }
  },
  async deleteByProjectId(projectId) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.analysis.findMany({
        where: { projectId },
        select: { id: true },
      });
      const analysisIds = existing.map((item) => item.id);
      if (analysisIds.length) {
        await tx.analysis.deleteMany({ where: { projectId } });
      }
      return analysisIds;
    });
  },
  async deleteChildrenByAnalysisId(analysisId) {
    await prisma.$transaction([
      prisma.question.deleteMany({ where: { analysisId } }),
      prisma.requirement.deleteMany({ where: { analysisId } }),
    ]);
  },
};
