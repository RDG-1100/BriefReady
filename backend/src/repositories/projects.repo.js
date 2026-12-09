// TODO(db): swap for prisma
import { createId } from "../utils/id.js";

const projects = new Map();
const copy = (value) => structuredClone(value);

export const projectsRepository = {
  async create(data) {
    const now = new Date();
    const project = {
      id: createId(),
      userId: data.userId,
      title: data.title,
      clientName: data.clientName ?? null,
      status: "DRAFT",
      createdAt: now,
      updatedAt: now,
    };
    projects.set(project.id, project);
    return copy(project);
  },
  async findById(id) {
    const project = projects.get(id);
    return project ? copy(project) : null;
  },
  async listByUserId(userId, { status, search, page, limit }) {
    const filtered = [...projects.values()].filter((project) => {
      const matchesStatus = !status || project.status === status;
      const term = search?.toLocaleLowerCase();
      const matchesSearch =
        !term ||
        project.title.toLocaleLowerCase().includes(term) ||
        project.clientName?.toLocaleLowerCase().includes(term);
      return project.userId === userId && matchesStatus && matchesSearch;
    });
    const start = (page - 1) * limit;
    return {
      data: copy(filtered.slice(start, start + limit)),
      total: filtered.length,
    };
  },
  async update(id, data) {
    const project = projects.get(id);
    if (!project) return null;
    Object.assign(project, data, { updatedAt: new Date() });
    return copy(project);
  },
  async deleteById(id) {
    const project = projects.get(id);
    if (!project) return null;
    projects.delete(id);
    return copy(project);
  },
  async listByUserIdAll(userId) {
    return copy([...projects.values()].filter((item) => item.userId === userId));
  },
};
