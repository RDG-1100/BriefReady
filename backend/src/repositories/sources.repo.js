// TODO(db): swap for prisma
import { createId } from "../utils/id.js";

const sources = new Map();
const copy = (value) => structuredClone(value);

export const sourcesRepository = {
  async create(data) {
    if (
      data.gmailMessageId &&
      [...sources.values()].some(
        (item) =>
          item.projectId === data.projectId &&
          item.gmailMessageId === data.gmailMessageId,
      )
    ) {
      return null;
    }
    const source = {
      id: createId(),
      projectId: data.projectId,
      type: data.type,
      body: data.body,
      subject: data.subject ?? null,
      sender: data.sender ?? null,
      receivedAt: data.receivedAt ?? null,
      gmailMessageId: data.gmailMessageId ?? null,
      createdAt: new Date(),
    };
    sources.set(source.id, source);
    return copy(source);
  },
  async findById(id) {
    const source = sources.get(id);
    return source ? copy(source) : null;
  },
  async listByProjectId(projectId) {
    return copy(
      [...sources.values()]
        .filter((source) => source.projectId === projectId)
        .sort((a, b) => a.createdAt - b.createdAt),
    );
  },
  async findByProjectAndGmailId(projectId, gmailMessageId) {
    const source = [...sources.values()].find(
      (item) =>
        item.projectId === projectId &&
        item.gmailMessageId === gmailMessageId,
    );
    return source ? copy(source) : null;
  },
  async deleteById(id) {
    const source = sources.get(id);
    if (!source) return null;
    sources.delete(id);
    return copy(source);
  },
  async deleteByProjectId(projectId) {
    const deleted = [];
    for (const [id, source] of sources) {
      if (source.projectId === projectId) {
        sources.delete(id);
        deleted.push(source);
      }
    }
    return copy(deleted);
  },
};
