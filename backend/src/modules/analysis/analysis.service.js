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

function mockAnalyze() {
  return {
    summary: "Mock analysis completed.",
    model: "mock",
    requirements: [],
    questions: [],
  };
}

async function executeAnalysis(
  analysisId,
  sources,
  analyze = (input) => aiService.analyze(input),
) {
  try {
    await analysisRepository.deleteChildrenByAnalysisId(analysisId);
    const result = analysisResultSchema.parse(await analyze(sources));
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
    await analysisRepository.update(analysisId, {
      status: "DONE",
      summary: result.summary,
      model: result.model,
      rawOutput: result,
      error: null,
    });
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
  async analyzeAndWait(projectId, userId) {
    const project = await projectsRepository.findById(projectId);
    assertOwner(project, userId);
    const sources = await sourcesRepository.listByProjectId(projectId);
    if (!sources.length) throw new ApiError(400, "Add at least one source first");

    const creation = await analysisRepository.createForPendingProject(projectId);
    if (creation.kind === "not_found") {
      throw new ApiError(404, "Project not found");
    }
    if (creation.kind === "not_pending") {
      throw new ApiError(409, "Only analysis-pending projects can be analysed");
    }
    if (creation.kind === "in_progress") {
      throw new ApiError(409, "Analysis is already in progress for this project");
    }

    if (creation.kind === "created") {
      const analyze = process.env.AI_MODE === "mock" ? mockAnalyze : undefined;
      await executeAnalysis(creation.analysis.id, sources, analyze);
    }

    return analysisRepository.findById(creation.analysis.id);
  },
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
    const creation = await analysisRepository.createForPendingProject(projectId);
    if (creation.kind === "not_found") {
      throw new ApiError(404, "Project not found");
    }
    if (creation.kind === "not_pending") {
      throw new ApiError(409, "Only analysis-pending projects can be analysed");
    }
    if (creation.kind === "in_progress") {
      throw new ApiError(409, "Analysis is already in progress for this project");
    }
    if (creation.kind === "completed") {
      return {
        analysisId: creation.analysis.id,
        status: creation.analysis.status,
      };
    }

    scheduleAnalysis(creation.analysis.id, sources);
    return {
      analysisId: creation.analysis.id,
      status: creation.analysis.status,
    };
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
    const sources = await sourcesRepository.listByProjectId(analysis.projectId);
    if (!sources.length) throw new ApiError(400, "Add at least one source first");
    const retry = await analysisRepository.retryIfFailed(id, analysis.projectId);
    if (retry.kind === "not_found") throw new ApiError(404, "Analysis not found");
    if (retry.kind === "not_pending") {
      throw new ApiError(409, "Only analysis-pending projects can be analysed");
    }
    if (retry.kind === "in_progress") {
      throw new ApiError(409, "Analysis is already in progress for this project");
    }
    if (retry.kind === "not_failed") {
      throw new ApiError(409, "Only failed analyses can be retried");
    }
    scheduleAnalysis(retry.analysis.id, sources);
    return { analysisId: retry.analysis.id, status: retry.analysis.status };
  },
};
