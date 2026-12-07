import { schedulesService as s } from './schedules.service.js';

export const schedulesController = {
  list: async (req, res) => res.json({ items: await s.list(req.userId) }),
  today: async (req, res) => res.json({ items: await s.forDate(req.userId, req.query.date) }),
  create: async (req, res) => res.status(201).json(await s.create(req.userId, req.body)),
  update: async (req, res) => res.json(await s.update(req.userId, req.params.id, req.body)),
  remove: async (req, res) => { await s.remove(req.userId, req.params.id); res.status(204).end(); },
};
