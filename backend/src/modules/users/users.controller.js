import { usersService } from "./users.service.js";

export const usersController = {
  async getMe(req, res) {
    res.json(await usersService.getMe(req.user.id));
  },
  async deleteMe(req, res) {
    await usersService.deleteMe(req.user.id);
    res.status(204).end();
  },
};
