import { gmailService } from "./gmail.service.js";

export const gmailController = {
  async status(req, res) {
    res.json(await gmailService.status());
  },
  async listMessages(req, res) {
    res.json(await gmailService.listMessages(req.user.id, req.query));
  },
  async getMessage(req, res) {
    res.json(
      await gmailService.getMessage(req.user.id, req.params.messageId),
    );
  },
  async importMessages(req, res) {
    const sources = await gmailService.importMessages(
      req.user.id,
      req.body.projectId,
      req.body.messageIds,
    );
    res.status(201).json({ data: sources });
  },
};
