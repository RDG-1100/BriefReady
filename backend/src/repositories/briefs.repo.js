// TODO(db): swap for prisma
import { createId } from "../utils/id.js";

const briefs = new Map();
const checklistItems = new Map();
const copy = (value) => structuredClone(value);

export const briefsRepository = {
  async create(data) {
    if ([...briefs.values()].some((item) => item.projectId === data.projectId)) {
      return null;
    }
    const now = new Date();
    const brief = {
      id: createId(),
      projectId: data.projectId,
      analysisId: data.analysisId,
      title: data.title,
      content: data.content,
      createdAt: now,
      updatedAt: now,
    };
    briefs.set(brief.id, brief);
    return copy(brief);
  },
  async findById(id) {
    const brief = briefs.get(id);
    return brief ? copy(brief) : null;
  },
  async findByProjectId(projectId) {
    const brief = [...briefs.values()].find(
      (item) => item.projectId === projectId,
    );
    return brief ? copy(brief) : null;
  },
  async update(id, data) {
    const brief = briefs.get(id);
    if (!brief) return null;
    Object.assign(brief, data, { updatedAt: new Date() });
    return copy(brief);
  },
  async createChecklistItem(data) {
    const item = {
      id: createId(),
      briefId: data.briefId,
      text: data.text,
      done: data.done ?? false,
      position: data.position,
    };
    checklistItems.set(item.id, item);
    return copy(item);
  },
  async findChecklistItemById(id) {
    const item = checklistItems.get(id);
    return item ? copy(item) : null;
  },
  async listChecklistItems(briefId) {
    return copy(
      [...checklistItems.values()]
        .filter((item) => item.briefId === briefId)
        .sort((a, b) => a.position - b.position),
    );
  },
  async updateChecklistItem(id, data) {
    const item = checklistItems.get(id);
    if (!item) return null;
    Object.assign(item, data);
    return copy(item);
  },
  async deleteChecklistItem(id) {
    const item = checklistItems.get(id);
    if (!item) return null;
    checklistItems.delete(id);
    return copy(item);
  },
  async deleteById(id) {
    const brief = briefs.get(id);
    if (!brief) return null;
    briefs.delete(id);
    for (const [itemId, item] of checklistItems) {
      if (item.briefId === id) checklistItems.delete(itemId);
    }
    return copy(brief);
  },
  async deleteByProjectId(projectId) {
    const brief = [...briefs.values()].find(
      (item) => item.projectId === projectId,
    );
    if (!brief) return null;
    return this.deleteById(brief.id);
  },
};
