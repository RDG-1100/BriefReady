import { briefsRepository } from "../../repositories/briefs.repo.js";
import { analysisRepository } from "../../repositories/analysis.repo.js";
import { projectsRepository } from "../../repositories/projects.repo.js";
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
  async generate(analysisId, userId, regenerate) {
    const analysis = await analysisRepository.findById(analysisId);
    if (!analysis) throw new ApiError(404, "Analysis not found");
    if (analysis.status !== "DONE") {
      throw new ApiError(409, "Briefs require a completed analysis");
    }
    const project = await projectsRepository.findById(analysis.projectId);
    assertOwner(project, userId);
    const existing = await briefsRepository.findByProjectId(project.id);
    if (existing && !regenerate) {
      throw new ApiError(409, "A brief already exists for this project");
    }
    if (existing) await briefsRepository.deleteById(existing.id);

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
    const brief = await briefsRepository.create({
      projectId: project.id,
      analysisId,
      title: `${project.title} brief`,
      content,
    });
    if (!brief) {
      throw new ApiError(409, "A brief already exists for this project");
    }
    const checklistText = requirements
      .filter((item) => item.type === "CONFIRMED")
      .map((item) => item.text);
    for (const [position, text] of checklistText.entries()) {
      await briefsRepository.createChecklistItem({
        briefId: brief.id,
        text,
        done: false,
        position,
      });
    }
    await projectsRepository.update(project.id, { status: "BRIEFED" });
    return {
      ...brief,
      checklist: await briefsRepository.listChecklistItems(brief.id),
    };
  },
  async getByProject(projectId, userId) {
    assertOwner(await projectsRepository.findById(projectId), userId);
    const brief = await briefsRepository.findByProjectId(projectId);
    if (!brief) throw new ApiError(404, "Brief not found");
    return {
      ...brief,
      checklist: await briefsRepository.listChecklistItems(brief.id),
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
