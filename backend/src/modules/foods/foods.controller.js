import { foodsService as s } from './foods.service.js';

export const foodsController = {
  search: async (req, res) => res.json({ items: await s.search(req.query.q) }),
};
