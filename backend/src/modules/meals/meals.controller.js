import { mealsService as s } from './meals.service.js';

export const mealsController = {
  list: async (req, res) => res.json(await s.list(req.userId, req.query)),
  create: async (req, res) => res.status(201).json(await s.create(req.userId, req.body)),
  update: async (req, res) => res.json(await s.update(req.userId, req.params.id, req.body)),
  remove: async (req, res) => { await s.remove(req.userId, req.params.id); res.status(204).end(); },
  water: async (req, res) => res.json(await s.setWater(req.userId, req.body)),
};
