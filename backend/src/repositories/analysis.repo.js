// TODO(db): swap for prisma
import { createId } from "../utils/id.js";

const analyses = new Map();
const requirements = new Map();
const questions = new Map();
const copy = (value) => structuredClone(value);

export const analysisRepository = {
  async create(data) {
    const now = new Date();
    const analysis = {
      id: createId(),
      projectId: data.projectId,
      status: "PENDING",
      summary: null,
      model: null,
      rawOutput: null,
      error: null,
      createdAt: now,
      updatedAt: now,
    };
    analyses.set(analysis.id, analysis);
    return copy(analysis);
  },
  async findById(id) {
    const analysis = analyses.get(id);
    return analysis ? copy(analysis) : null;
  },
  async listByProjectId(projectId) {
    return copy(
      [...analyses.values()]
        .filter((analysis) => analysis.projectId === projectId)
        .sort((a, b) => b.createdAt - a.createdAt),
    );
  },
  async update(id, data) {
    const analysis = analyses.get(id);
    if (!analysis) return null;
    Object.assign(analysis, data, { updatedAt: new Date() });
    return copy(analysis);
  },
  async createRequirement(data) {
    const requirement = { id: createId(), ...data };
    requirements.set(requirement.id, requirement);
    return copy(requirement);
  },
  async listRequirements(analysisId, type) {
    return copy(
      [...requirements.values()]
        .filter(
          (item) =>
            item.analysisId === analysisId && (!type || item.type === type),
        )
        .sort((a, b) => a.position - b.position),
    );
  },
  async findRequirementById(id) {
    const item = requirements.get(id);
    return item ? copy(item) : null;
  },
  async createQuestion(data) {
    const question = { id: createId(), ...data };
    questions.set(question.id, question);
    return copy(question);
  },
  async listQuestions(analysisId) {
    return copy(
      [...questions.values()]
        .filter((question) => question.analysisId === analysisId)
        .sort((a, b) => a.position - b.position),
    );
  },
  async findQuestionById(id) {
    const question = questions.get(id);
    return question ? copy(question) : null;
  },
  async updateQuestion(id, data) {
    const question = questions.get(id);
    if (!question) return null;
    Object.assign(question, data);
    return copy(question);
  },
  async deleteQuestion(id) {
    const question = questions.get(id);
    if (!question) return null;
    questions.delete(id);
    return copy(question);
  },
  async deleteByProjectId(projectId) {
    const analysisIds = [...analyses.values()]
      .filter((item) => item.projectId === projectId)
      .map((item) => item.id);
    const analysisIdSet = new Set(analysisIds);
    for (const [id, item] of requirements) {
      if (analysisIdSet.has(item.analysisId)) requirements.delete(id);
    }
    for (const [id, item] of questions) {
      if (analysisIdSet.has(item.analysisId)) questions.delete(id);
    }
    for (const id of analysisIds) analyses.delete(id);
    return analysisIds;
  },
  async deleteChildrenByAnalysisId(analysisId) {
    for (const [id, item] of requirements) {
      if (item.analysisId === analysisId) requirements.delete(id);
    }
    for (const [id, item] of questions) {
      if (item.analysisId === analysisId) questions.delete(id);
    }
  },
};
