import { calendarService as s } from './calendar.service.js';

export const calendarController = {
  month: async (req, res) => res.json(await s.month(req.userId, req.query)),
  mark: async (req, res) => res.json(await s.mark(req.userId, req.body)),
  unmark: async (req, res) => { await s.unmark(req.userId, req.query); res.status(204).end(); },
};
