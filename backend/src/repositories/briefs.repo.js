import { prisma } from "../config/db.js";

export const briefsRepository = {
  async findById(id) {
    return prisma.brief.findUnique({ where: { id } });
  },
  async findByProjectId(projectId) {
    return prisma.brief.findUnique({ where: { projectId } });
  },
  async createWithChecklistAndSetProjectAnalysed(data, checklistText, regenerate) {
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${data.projectId}))`;

        const activeAnalysis = await tx.analysis.findFirst({
          where: { projectId: data.projectId, status: "PENDING" },
        });
        if (activeAnalysis) return { conflict: true };

        const existing = await tx.brief.findUnique({
          where: { projectId: data.projectId },
        });

        if (existing && !regenerate) {
          if (existing.analysisId !== data.analysisId) {
            return { conflict: true };
          }

          const checklist = await tx.checklistItem.findMany({
            where: { briefId: existing.id },
            orderBy: { position: "asc" },
          });
          await tx.project.update({
            where: { id: data.projectId },
            data: { status: "ANALYSED" },
          });
          return { brief: existing, checklist, conflict: false };
        }

        if (existing) {
          await tx.brief.delete({ where: { id: existing.id } });
        }

        const brief = await tx.brief.create({
          data: {
            projectId: data.projectId,
            analysisId: data.analysisId,
            title: data.title,
            content: data.content,
          },
        });

        if (checklistText.length > 0) {
          await tx.checklistItem.createMany({
            data: checklistText.map((text, position) => ({
              briefId: brief.id,
              text,
              done: false,
              position,
            })),
          });
        }

        await tx.project.update({
          where: { id: data.projectId },
          data: { status: "ANALYSED" },
        });

        return {
          brief,
          checklist: await tx.checklistItem.findMany({
            where: { briefId: brief.id },
            orderBy: { position: "asc" },
          }),
          conflict: false,
        };
      });
    } catch (error) {
      if (error?.code === "P2002") return null;
      throw error;
    }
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
