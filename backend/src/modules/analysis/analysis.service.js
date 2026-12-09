import { analysisRepository } from "../../repositories/analysis.repo.js";
import { projectsRepository } from "../../repositories/projects.repo.js";
import { sourcesRepository } from "../../repositories/sources.repo.js";
import { assertOwner } from "../../utils/ownership.js";
import { ApiError } from "../../utils/ApiError.js";
import { aiService } from "./ai.service.js";
import { analysisResultSchema } from "./analysis.schema.js";

async function getOwnedAnalysis(id, userId) {
  const analysis = await analysisRepository.findById(id);
  if (!analysis) throw new ApiError(404, "Analysis not found");
  const project = await projectsRepository.findById(analysis.projectId);
  assertOwner(project, userId);
  return { analysis, project };
}

async function executeAnalysis(analysisId, sources) {
  try {
    await analysisRepository.deleteChildrenByAnalysisId(analysisId);
    const result = analysisResultSchema.parse(await aiService.analyze(sources));
    const savedRequirements = [];
    for (const requirement of result.requirements) {
      const source = requirement.sourceId
        ? sources.find((item) => item.id === requirement.sourceId)
        : null;
      const offsetsMatch =
        source &&
        requirement.sourceQuote !== null &&
        requirement.startOffset !== null &&
        requirement.endOffset !== null &&
        source.body.slice(
          requirement.startOffset,
          requirement.endOffset,
        ) === requirement.sourceQuote;
      savedRequirements.push(
        await analysisRepository.createRequirement({
          ...requirement,
          analysisId,
          sourceId: source ? source.id : null,
          sourceQuote: offsetsMatch ? requirement.sourceQuote : null,
          startOffset: offsetsMatch ? requirement.startOffset : null,
          endOffset: offsetsMatch ? requirement.endOffset : null,
        }),
      );
    }
    for (const question of result.questions) {
      await analysisRepository.createQuestion({
        analysisId,
        requirementId:
          question.requirementIndex === null
            ? null
            : savedRequirements[question.requirementIndex]?.id ?? null,
        text: question.text,
        status: question.status,
        answer: question.answer,
        position: question.position,
      });
    }
    const analysis = await analysisRepository.update(analysisId, {
      status: "DONE",
      summary: result.summary,
      model: result.model,
      rawOutput: result,
      error: null,
    });
    await projectsRepository.update(analysis.projectId, { status: "ANALYSED" });
  } catch (error) {
    await analysisRepository.deleteChildrenByAnalysisId(analysisId);
    await analysisRepository.update(analysisId, {
      status: "FAILED",
      error: error.message,
    });
  }
}

function scheduleAnalysis(analysisId, sources) {
  setImmediate(() => {
    void executeAnalysis(analysisId, sources);
  });
}

export const analysisService = {
  async create(projectId, userId, sourceIds) {
    const project = await projectsRepository.findById(projectId);
    assertOwner(project, userId);
    const projectSources = await sourcesRepository.listByProjectId(projectId);
    const sources = sourceIds
      ? projectSources.filter((source) => sourceIds.includes(source.id))
      : projectSources;
    if (sourceIds && sources.length !== new Set(sourceIds).size) {
      throw new ApiError(404, "One or more sources not found");
    }
    if (!sources.length) throw new ApiError(400, "Add at least one source first");
    const analysis = await analysisRepository.create({ projectId });
    scheduleAnalysis(analysis.id, sources);
    return { analysisId: analysis.id, status: analysis.status };
  },
  async listByProject(projectId, userId, { page, limit }) {
    const project = await projectsRepository.findById(projectId);
    assertOwner(project, userId);
    const all = await analysisRepository.listByProjectId(projectId);
    const start = (page - 1) * limit;
    return {
      data: all.slice(start, start + limit),
      page,
      limit,
      total: all.length,
    };
  },
  async get(id, userId) {
    const { analysis } = await getOwnedAnalysis(id, userId);
    const [requirements, questions] = await Promise.all([
      analysisRepository.listRequirements(id),
      analysisRepository.listQuestions(id),
    ]);
    return { ...analysis, requirements, questions };
  },
  async listRequirements(id, userId, { type, page, limit }) {
    await getOwnedAnalysis(id, userId);
    const all = await analysisRepository.listRequirements(id, type);
    const start = (page - 1) * limit;
    return {
      data: all.slice(start, start + limit),
      page,
      limit,
      total: all.length,
    };
  },
  async listQuestions(id, userId, { page, limit }) {
    await getOwnedAnalysis(id, userId);
    const all = await analysisRepository.listQuestions(id);
    const start = (page - 1) * limit;
    return {
      data: all.slice(start, start + limit),
      page,
      limit,
      total: all.length,
    };
  },
  async updateQuestion(id, userId, data) {
    const question = await analysisRepository.findQuestionById(id);
    if (!question) throw new ApiError(404, "Question not found");
    await getOwnedAnalysis(question.analysisId, userId);
    return analysisRepository.updateQuestion(id, data);
  },
  async retry(id, userId) {
    const { analysis } = await getOwnedAnalysis(id, userId);
    if (analysis.status !== "FAILED") {
      throw new ApiError(409, "Only failed analyses can be retried");
    }
    const sources = await sourcesRepository.listByProjectId(analysis.projectId);
    await analysisRepository.update(id, {
      status: "PENDING",
      error: null,
    });
    scheduleAnalysis(id, sources);
    return { analysisId: id, status: "PENDING" };
  },
};
