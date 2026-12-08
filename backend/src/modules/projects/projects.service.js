import { projectsRepository } from "../../repositories/projects.repo.js";
import { sourcesRepository } from "../../repositories/sources.repo.js";
import { analysisRepository } from "../../repositories/analysis.repo.js";
import { briefsRepository } from "../../repositories/briefs.repo.js";
import { assertOwner } from "../../utils/ownership.js";
import { ApiError } from "../../utils/ApiError.js";

export const projectsService = {
  async create(userId, data) {
    return projectsRepository.create({ ...data, userId });
  },
  async list(userId, filters) {
    return projectsRepository.listByUserId(userId, filters);
  },
  async getOwned(id, userId) {
    return assertOwner(await projectsRepository.findById(id), userId);
  },
  async update(id, userId, data) {
    await this.getOwned(id, userId);
    return projectsRepository.update(id, data);
  },
  async delete(id, userId) {
    await this.getOwned(id, userId);
    await sourcesRepository.deleteByProjectId(id);
    await analysisRepository.deleteByProjectId(id);
    await briefsRepository.deleteByProjectId(id);
    const deleted = await projectsRepository.deleteById(id);
    if (!deleted) throw new ApiError(404, "Project not found");
    return deleted;
  },
};
