import {
  generateProjectClarificationEmail,
  sendProjectClarificationEmail,
} from "./emails.service.js";

export const emailsController = {
  async generateClarificationEmail(req, res) {
    const draft = await generateProjectClarificationEmail(
      req.params.id,
      req.user.id,
    );
    res.json(draft);
  },
  async sendClarificationEmail(req, res) {
    const result = await sendProjectClarificationEmail(
      req.params.id,
      req.user.id,
      req.user.clerkId,
      req.body,
    );
    res.json(result);
  },
};
