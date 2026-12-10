import { prisma } from "../../config/db.js";
import { briefsRepository } from "../../repositories/briefs.repo.js";
import { analysisRepository } from "../../repositories/analysis.repo.js";
import { projectsRepository } from "../../repositories/projects.repo.js";
import { analysisService } from "../analysis/analysis.service.js";
import { assertOwner } from "../../utils/ownership.js";
import { ApiError } from "../../utils/ApiError.js";
import { briefContentSchema } from "./briefs.schema.js";

async function getOwnedBrief(id, userId) {
  const brief = await briefsRepository.findById(id);
  if (!brief) throw new ApiError(404, "Brief not found");
  assertOwner(await projectsRepository.findById(brief.projectId), userId);
  return brief;
}

function contentAsText(content, markdown) {
  const lines = [];
  for (const [key, value] of Object.entries(content)) {
    const heading = key.replace(/[A-Z]/g, (letter) => ` ${letter}`).toUpperCase();
    lines.push(markdown ? `## ${heading}` : heading);
    if (Array.isArray(value)) {
      lines.push(...(value.length ? value.map((item) => `- ${item}`) : ["- None"]));
    } else {
      lines.push(value || "Not specified");
    }
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

export const briefsService = {
  async createBriefFromText(userId, { body, subject, senderName }) {
    const firstLine = body.split(/\r?\n/, 1)[0].trim().slice(0, 80);
    const emailSubject = subject?.trim() || firstLine || "Pasted email";
    const sender = senderName?.trim() || "Pasted email";
    const { project } = await prisma.$transaction(async (tx) => {
      const createdProject = await tx.project.create({
        data: {
          userId,
          title: emailSubject,
          status: "ANALYSIS_PENDING",
        },
      });
      await tx.source.create({
        data: {
          projectId: createdProject.id,
          type: "PASTED",
          body,
          subject: emailSubject,
          sender,
          receivedAt: new Date(),
        },
      });
      return { project: createdProject };
    });

    const analysis = await analysisService.analyzeAndWait(project.id, userId);
    if (analysis.status !== "DONE") {
      throw new ApiError(502, "Analysis failed");
    }

    const brief = await this.generate(analysis.id, userId, false);
    return {
      ...brief,
      analysis: await analysisService.get(analysis.id, userId),
    };
  },
  async generate(analysisId, userId, regenerate) {
    const analysis = await analysisRepository.findById(analysisId);
    if (!analysis) throw new ApiError(404, "Analysis not found");
    if (analysis.status !== "DONE") {
      throw new ApiError(409, "Briefs require a completed analysis");
    }
    const project = await projectsRepository.findById(analysis.projectId);
    assertOwner(project, userId);

    const requirements = await analysisRepository.listRequirements(analysisId);
    const questions = await analysisRepository.listQuestions(analysisId);
    const content = briefContentSchema.parse({
      overview: analysis.summary ?? "",
      goals: requirements
        .filter((item) => item.type === "CONFIRMED")
        .map((item) => item.text),
      scope: requirements
        .filter((item) => item.type === "CONFIRMED" || item.type === "UNCLEAR")
        .map((item) => item.text),
      constraints: requirements
        .filter((item) => item.type === "MISSING")
        .map((item) => item.text),
      timeline: "Not specified",
      budget: "Not specified",
      assumptions: ["The provided project sources are accurate and current."],
      openQuestions: questions.map((item) => item.text),
    });
    const checklistText = requirements
      .filter((item) => item.type === "CONFIRMED")
      .map((item) => item.text);
    const saved = await briefsRepository.createWithChecklistAndSetProjectAnalysed(
      {
        projectId: project.id,
        analysisId,
        title: `${project.title} brief`,
        content,
      },
      checklistText,
      regenerate,
    );
    if (!saved || saved.conflict) {
      throw new ApiError(409, "A brief already exists for this project");
    }
    return {
      ...saved.brief,
      checklist: saved.checklist,
      projectStatus: "ANALYSED",
    };
  },
  async getByProject(projectId, userId) {
    const project = await projectsRepository.findById(projectId);
    assertOwner(project, userId);
    const brief = await briefsRepository.findByProjectId(projectId);
    if (!brief) throw new ApiError(404, "Brief not found");
    return {
      ...brief,
      checklist: await briefsRepository.listChecklistItems(brief.id),
      projectStatus: project.status,
    };
  },
  async get(id, userId) {
    const brief = await getOwnedBrief(id, userId);
    return {
      ...brief,
      checklist: await briefsRepository.listChecklistItems(brief.id),
    };
  },
  async update(id, userId, data) {
    await getOwnedBrief(id, userId);
    return briefsRepository.update(id, data);
  },
  async createChecklistItem(briefId, userId, text) {
    await getOwnedBrief(briefId, userId);
    const existing = await briefsRepository.listChecklistItems(briefId);
    return briefsRepository.createChecklistItem({
      briefId,
      text,
      done: false,
      position: existing.length,
    });
  },
  async updateChecklistItem(id, userId, data) {
    const item = await briefsRepository.findChecklistItemById(id);
    if (!item) throw new ApiError(404, "Checklist item not found");
    await getOwnedBrief(item.briefId, userId);
    return briefsRepository.updateChecklistItem(id, data);
  },
  async deleteChecklistItem(id, userId) {
    const item = await briefsRepository.findChecklistItemById(id);
    if (!item) throw new ApiError(404, "Checklist item not found");
    await getOwnedBrief(item.briefId, userId);
    return briefsRepository.deleteChecklistItem(id);
  },
  async export(id, userId, format) {
    const brief = await getOwnedBrief(id, userId);
    const markdown = format === "md";
    return {
      contentType: markdown ? "text/markdown; charset=utf-8" : "text/plain; charset=utf-8",
      fileName: `${brief.title.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-|-$/g, "") || "brief"}.${format}`,
      body: `# ${brief.title}\n\n${contentAsText(brief.content, markdown)}`,
    };
  },
};
