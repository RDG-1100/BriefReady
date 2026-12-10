import { prisma } from "../config/db.js";

export const analysisRepository = {
  async createForPendingProject(projectId) {
    return prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${projectId}))`;

      const project = await tx.project.findUnique({
        where: { id: projectId },
        select: { status: true },
      });
      if (!project) return { kind: "not_found" };
      if (project.status !== "ANALYSIS_PENDING") return { kind: "not_pending" };

      const activeAnalysis = await tx.analysis.findFirst({
        where: { projectId, status: "PENDING" },
      });
      if (activeAnalysis) return { kind: "in_progress", analysis: activeAnalysis };

      const latestAnalysis = await tx.analysis.findFirst({
        where: { projectId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });
      if (latestAnalysis?.status === "DONE") {
        const brief = await tx.brief.findUnique({ where: { projectId } });
        if (!brief) return { kind: "completed", analysis: latestAnalysis };
      }

      const analysis = await tx.analysis.create({ data: { projectId } });
      return { kind: "created", analysis };
    });
  },
  async retryIfFailed(id, projectId) {
    return prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${projectId}))`;

      const project = await tx.project.findUnique({
        where: { id: projectId },
        select: { status: true },
      });
      if (!project) return { kind: "not_found" };
      if (project.status !== "ANALYSIS_PENDING") return { kind: "not_pending" };

      const analysis = await tx.analysis.findUnique({ where: { id } });
      if (!analysis || analysis.projectId !== projectId) {
        return { kind: "not_found" };
      }
      if (analysis.status !== "FAILED") return { kind: "not_failed", analysis };

      const activeAnalysis = await tx.analysis.findFirst({
        where: { projectId, status: "PENDING" },
      });
      if (activeAnalysis) return { kind: "in_progress", analysis: activeAnalysis };

      return {
        kind: "retried",
        analysis: await tx.analysis.update({
          where: { id },
          data: { status: "PENDING", error: null },
        }),
      };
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
