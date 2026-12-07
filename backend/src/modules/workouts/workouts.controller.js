import { workoutsService as s } from './workouts.service.js';

export const workoutsController = {
  activities: (_req, res) => res.json({ items: s.activities() }),
  estimate: async (req, res) => res.json(await s.estimate(req.userId, req.query)),
  list: async (req, res) => res.json(await s.list(req.userId, req.query)),
  get: async (req, res) => res.json(await s.get(req.userId, req.params.id)),
  create: async (req, res) => res.status(201).json(await s.create(req.userId, req.body)),
  update: async (req, res) => res.json(await s.update(req.userId, req.params.id, req.body)),
  remove: async (req, res) => { await s.remove(req.userId, req.params.id); res.status(204).end(); },
};
