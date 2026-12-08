// TODO(db): swap for prisma
import { createId } from "../utils/id.js";

const users = new Map();
const copy = (value) => structuredClone(value);

export const usersRepository = {
  async create(data) {
    const now = new Date();
    const user = {
      id: data.id ?? createId(),
      clerkId: data.clerkId,
      email: data.email,
      name: data.name ?? null,
      createdAt: now,
      updatedAt: now,
    };
    users.set(user.id, user);
    return copy(user);
  },
  async findById(id) {
    const user = users.get(id);
    return user ? copy(user) : null;
  },
  async findByClerkId(clerkId) {
    const user = [...users.values()].find((item) => item.clerkId === clerkId);
    return user ? copy(user) : null;
  },
  async findOrCreate(data) {
    const existing = [...users.values()].find(
      (item) => item.clerkId === data.clerkId,
    );
    if (existing) return copy(existing);
    return this.create(data);
  },
  async deleteById(id) {
    const user = users.get(id);
    if (!user) return null;
    users.delete(id);
    return copy(user);
  },
};
