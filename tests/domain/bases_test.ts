import { assertEquals } from 'jsr:@std/assert@1';
import { ComposedRecipe } from '../../src/domain/ComposedRecipe.ts';
import { NeededBases } from '../../src/domain/NeededBases.ts';
import { NumberedSteps } from '../../src/domain/NumberedSteps.ts';
import { ReadyMade } from '../../src/domain/ReadyMade.ts';
import { RecipeCard } from '../../src/domain/RecipeCard.ts';
import { RecipeFilter } from '../../src/domain/RecipeFilter.ts';
import { RecipeServing } from '../../src/domain/RecipeServing.ts';
import { RecipeYield } from '../../src/domain/RecipeYield.ts';
import { Seasons } from '../../src/domain/Seasons.ts';

const gram = { id: 'g', name: 'gramme', abbreviation: 'g', is_measured: true };
const row = (id: string, quantity: number | null) => ({ id, product_id: id, quantity, units: gram, shopping_products: { id, name: id, aisle_id: 'a', is_always_home: false } });
const plain = { servings: 4, yield_quantity: null, yield_unit: null, ready_product: null, ready_quantity: null, ready_unit: null, steps: [], recipe_tags: [], recipe_bases: [], origins: null };
const dough = {
  ...plain, id: 'dough', title: 'Pâte à pizza', recipe_type: 'base', diet: 'vegan', prep_time: 30, cook_time: null, yield_quantity: 4, yield_unit: 'pâtons',
  ingredients: [row('Farine', 600), row('Sel', 15)], ready_product: { id: 'ready', name: 'Pâte toute faite', aisle_id: 'a', is_always_home: false }, ready_quantity: 1,
};
const pesto = { ...plain, id: 'pesto', title: 'Pesto', recipe_type: 'base', diet: 'vegetarian', yield_quantity: 400, yield_unit: 'g', ingredients: [row('Basilic', 40)] };
const pizza = {
  ...plain, id: 'pizza', title: 'Pizza', recipe_type: 'plat', diet: 'vegan', prep_time: 45, cook_time: 25, ingredients: [row('Tomate', 100), row('Sel', null)],
  recipe_bases: [{ base: dough, quantity: 4 }, { base: pesto, quantity: 100 }],
};
const lines = (bought: string[], factor: number) =>
  new NeededBases([{ recipe: pizza, factor }] as never, bought).Lines().map(({ product, quantity }) => [product.id, quantity]);

Deno.test('une recette commence par ses bases, à la bonne quantité', () => {
  const parts = new ComposedRecipe(pizza as never).Parts(1.5);
  assertEquals(parts.map(({ title, amount, factor }) => [title, amount, factor]), [['Pâte à pizza', '6 pâtons', 1.5], ['Pesto', '150 g', 0.375], ['Pizza', '', 1.5]]);
});

Deno.test('le temps et le régime tiennent compte des bases', () => {
  const card = new RecipeCard(pizza as never);
  assertEquals([card.Time(), card.Timing(), new ComposedRecipe(pizza as never).Diet()], ['1 h 40', '1 h 15 de préparation, 25 min de cuisson', 'vegetarian']);
});

Deno.test('une recette se trouve par sa base et par les ingrédients de sa base', () => {
  const found = (text: string) => new RecipeFilter({ text, type: '', season: false, diet: '', difficulty: '', origin: '', tag: '' }, new Seasons([], 1)).Kept([pizza] as never).length;
  assertEquals([found('pesto'), found('basilic'), found('poulet')], [1, 1, 0]);
});

Deno.test('une base faite maison donne ses ingrédients, achetée elle donne son produit', () => {
  assertEquals(lines([], 1.5), [['Farine', 900], ['Sel', 22.5], ['Basilic', 15], ['Tomate', 150], ['Sel', null]]);
  assertEquals(lines(['dough', 'pesto'], 1.5), [['ready', 2], ['Basilic', 15], ['Tomate', 150], ['Sel', null]]);
});

Deno.test('le choix maison ou acheté additionne les plats, pour les bases qui existent toutes faites', () => {
  const dishes = [{ recipe: pizza, factor: 0.5 }, { recipe: pizza, factor: 0.25 }];
  assertEquals(new NeededBases(dishes as never, ['dough']).Choices(), [
    { id: 'dough', name: 'Pâte à pizza', amount: '3 pâtons', product: 'Pâte toute faite', isBought: true },
  ]);
});

Deno.test('un produit tout fait s’achète par nombre entier, sauf au poids', () => {
  const bag = { ...dough, ready_quantity: 400, ready_unit: gram };
  assertEquals([new ReadyMade(dough as never).Label(0.25), new ReadyMade(bag as never).Label(0.25)], ['Pâte toute faite, 1', 'Pâte toute faite, 100 g']);
});

Deno.test('une base annonce ce qu’elle donne, au singulier comme au pluriel', () => {
  const label = (yield_quantity: number | null, yield_unit: string | null, amount: number) => new RecipeYield({ yield_quantity, yield_unit, servings: 2 }).Label(amount);
  assertEquals([label(4, 'pâtons', 1), label(1, 'fond de tarte', 2), label(1, 'couscous', 1), label(250, 'g', 1), label(null, null, 2)], [
    '1 pâton', '2 fonds de tarte', '1 couscous', '1 g', '2 portions',
  ]);
});

Deno.test('une base se règle dans son unité, une recette en personnes', () => {
  const more = (recipe: unknown) => new RecipeServing(recipe as never).More();
  assertEquals([more(dough).Label(), more(pesto).Label(), more(pizza).Label()], ['Donne 5 pâtons', 'Donne 425 g', 'Pour 5 personnes']);
  assertEquals([more(dough).Factor(), new RecipeServing(pizza as never).Factor()], [1.25, 1]);
});

Deno.test('un titre ne compte pas parmi les étapes', () => {
  const steps = [{ is_title: true }, { is_title: false }, { is_title: true }, { is_title: false }];
  assertEquals([new NumberedSteps(steps).All().map(({ number }) => number), new NumberedSteps(steps).Total()], [[null, 1, null, 2], 2]);
});
