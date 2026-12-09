import { usersRepository } from "../../repositories/users.repo.js";
import { projectsRepository } from "../../repositories/projects.repo.js";
import { sourcesRepository } from "../../repositories/sources.repo.js";
import { analysisRepository } from "../../repositories/analysis.repo.js";
import { briefsRepository } from "../../repositories/briefs.repo.js";
import { ApiError } from "../../utils/ApiError.js";

function assertSelf(user, userId) {
  if (!user || user.id !== userId) throw new ApiError(404, "User not found");
  return user;
}

export const usersService = {
  async getMe(userId) {
    const user = await usersRepository.findById(userId);
    return assertSelf(user, userId);
  },
  async deleteMe(userId) {
    assertSelf(await usersRepository.findById(userId), userId);
    const projects = await projectsRepository.listByUserIdAll(userId);
    for (const project of projects) {
      await sourcesRepository.deleteByProjectId(project.id);
      await analysisRepository.deleteByProjectId(project.id);
      await briefsRepository.deleteByProjectId(project.id);
      await projectsRepository.deleteById(project.id);
    }
    return usersRepository.deleteById(userId);
  },
};
