import type { Diet, Difficulty, PriceLevel, RecipeType } from './Rows';

export class Labels {
  RecipeTypes(): [RecipeType, string, string][] {
    return [
      ['plat', 'Plat', 'Plats'],
      ['soupe', 'Soupe', 'Soupes'],
      ['apero', 'Apéro', 'Apéros'],
      ['entree', 'Entrée', 'Entrées'],
      ['dessert', 'Dessert', 'Desserts'],
      ['petit_dejeuner', 'Petit-déjeuner', 'Petits-déjeuners'],
      ['gouter', 'Goûter', 'Goûters'],
      ['boisson', 'Boisson', 'Boissons'],
      ['base', 'Base', 'Bases'],
    ];
  }

  Difficulties(): [Difficulty, string][] {
    return [['facile', 'Facile'], ['moyen', 'Moyen'], ['difficile', 'Difficile']];
  }

  Budgets(): [PriceLevel, string][] {
    return [['1', '€'], ['2', '€€'], ['3', '€€€']];
  }

  Diets(): [Diet, string][] {
    return [['vegan', 'Végétalien'], ['vegetarian', 'Végétarien'], ['pescetarian', 'Pescétarien'], ['none', 'Omnivore']];
  }
}
