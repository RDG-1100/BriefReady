import { sourcesService } from "./sources.service.js";

export const sourcesController = {
  async create(req, res) {
    res.status(201).json(
      await sourcesService.create(req.params.id, req.user.id, req.body),
    );
  },
  async list(req, res) {
    res.json(
      await sourcesService.list(req.params.id, req.user.id, req.query),
    );
  },
  async delete(req, res) {
    await sourcesService.delete(req.params.id, req.user.id);
    res.status(204).end();
  },
};
