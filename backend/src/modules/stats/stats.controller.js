import { statsService as s } from './stats.service.js';

export const statsController = {
  dashboard: async (req, res) => res.json(await s.dashboard(req.userId, req.query.date)),
  energy: (req, res) => res.json(s.energy(req.query)),
};
