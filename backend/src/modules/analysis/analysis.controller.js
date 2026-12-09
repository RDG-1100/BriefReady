import { analysisService } from "./analysis.service.js";

export const analysisController = {
  async create(req, res) {
    res.status(202).json(
      await analysisService.create(
        req.params.id,
        req.user.id,
        req.body.sourceIds,
      ),
    );
  },
  async listByProject(req, res) {
    res.json(
      await analysisService.listByProject(
        req.params.id,
        req.user.id,
        req.query,
      ),
    );
  },
  async get(req, res) {
    res.json(await analysisService.get(req.params.id, req.user.id));
  },
  async requirements(req, res) {
    res.json(
      await analysisService.listRequirements(
        req.params.id,
        req.user.id,
        req.query,
      ),
    );
  },
  async questions(req, res) {
    res.json(
      await analysisService.listQuestions(
        req.params.id,
        req.user.id,
        req.query,
      ),
    );
  },
  async updateQuestion(req, res) {
    res.json(
      await analysisService.updateQuestion(
        req.params.id,
        req.user.id,
        req.body,
      ),
    );
  },
  async retry(req, res) {
    res.status(202).json(
      await analysisService.retry(req.params.id, req.user.id),
    );
  },
};
