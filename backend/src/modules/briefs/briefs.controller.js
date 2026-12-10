import { briefsService } from "./briefs.service.js";

export const briefsController = {
  async createFromPaste(req, res) {
    res.status(201).json(
      await briefsService.createBriefFromText(req.user.id, req.body),
    );
  },
  async generate(req, res) {
    res.status(201).json(
      await briefsService.generate(
        req.params.id,
        req.user.id,
        req.query.regenerate === "true",
      ),
    );
  },
  async getByProject(req, res) {
    res.json(
      await briefsService.getByProject(req.params.id, req.user.id),
    );
  },
  async get(req, res) {
    res.json(await briefsService.get(req.params.id, req.user.id));
  },
  async update(req, res) {
    res.json(
      await briefsService.update(req.params.id, req.user.id, req.body),
    );
  },
  async createChecklistItem(req, res) {
    res.status(201).json(
      await briefsService.createChecklistItem(
        req.params.id,
        req.user.id,
        req.body.text,
      ),
    );
  },
  async updateChecklistItem(req, res) {
    res.json(
      await briefsService.updateChecklistItem(
        req.params.id,
        req.user.id,
        req.body,
      ),
    );
  },
  async deleteChecklistItem(req, res) {
    await briefsService.deleteChecklistItem(req.params.id, req.user.id);
    res.status(204).end();
  },
  async export(req, res) {
    const result = await briefsService.export(
      req.params.id,
      req.user.id,
      req.query.format,
    );
    res
      .set("Content-Type", result.contentType)
      .attachment(result.fileName)
      .send(result.body);
  },
};
