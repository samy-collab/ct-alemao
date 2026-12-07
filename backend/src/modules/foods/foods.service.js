import { foodsRepository as repo } from './foods.repository.js';

export const foodsService = {
  async search(term) {
    return (await repo.search(term)).map((f) => ({
      id: f.id, name: f.name, per100g: { kcal: f.kcal, proteinG: f.protein_g, carbsG: f.carbs_g, fatG: f.fat_g },
    }));
  },
};
