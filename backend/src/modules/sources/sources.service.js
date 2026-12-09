import { sourcesRepository } from "../../repositories/sources.repo.js";
import { projectsRepository } from "../../repositories/projects.repo.js";
import { assertOwner } from "../../utils/ownership.js";
import { ApiError } from "../../utils/ApiError.js";

export const sourcesService = {
  async create(projectId, userId, data) {
    const project = await projectsRepository.findById(projectId);
    assertOwner(project, userId);
    return sourcesRepository.create({
      projectId,
      type: "PASTED",
      body: data.body,
      subject: data.subject ?? null,
    });
  },
  async list(projectId, userId, { page, limit }) {
    const project = await projectsRepository.findById(projectId);
    assertOwner(project, userId);
    const all = await sourcesRepository.listByProjectId(projectId);
    const start = (page - 1) * limit;
    return {
      data: all.slice(start, start + limit),
      page,
      limit,
      total: all.length,
    };
  },
  async delete(sourceId, userId) {
    const source = await sourcesRepository.findById(sourceId);
    if (!source) throw new ApiError(404, "Source not found");
    const project = await projectsRepository.findById(source.projectId);
    assertOwner(project, userId);
    return sourcesRepository.deleteById(sourceId);
  },
};
