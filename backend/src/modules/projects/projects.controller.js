import { projectsService } from "./projects.service.js";

export const projectsController = {
  async create(req, res) {
    res.status(201).json(await projectsService.create(req.user.id, req.body));
  },
  async list(req, res) {
    const result = await projectsService.list(req.user.id, req.query);
    res.json({ ...result, page: req.query.page, limit: req.query.limit });
  },
  async get(req, res) {
    res.json(await projectsService.getOwned(req.params.id, req.user.id));
  },
  async update(req, res) {
    res.json(
      await projectsService.update(req.params.id, req.user.id, req.body),
    );
  },
  async delete(req, res) {
    await projectsService.delete(req.params.id, req.user.id);
    res.status(204).end();
  },
};
