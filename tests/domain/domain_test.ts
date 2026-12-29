import { assertEquals } from 'jsr:@std/assert@1';
import { BiteMarks } from '../../src/domain/BiteMarks.ts';
import { DietScale } from '../../src/domain/DietScale.ts';
import { Duration } from '../../src/domain/Duration.ts';
import { LastPlace } from '../../src/domain/LastPlace.ts';
import { WeekSlots } from '../../src/domain/Meal.ts';
import { CurrentWeek, PlanningWeek } from '../../src/domain/PlanningWeek.ts';
import { NeededBases } from '../../src/domain/NeededBases.ts';
import { NeededIngredients } from '../../src/domain/NeededIngredients.ts';
import { ProductCatalog } from '../../src/domain/ProductCatalog.ts';
import { ProductChoice } from '../../src/domain/ProductChoice.ts';
import { ProductEntry } from '../../src/domain/ProductEntry.ts';
import { Quantity } from '../../src/domain/Quantity.ts';
import { SearchText } from '../../src/domain/SearchText.ts';
import { Seasons } from '../../src/domain/Seasons.ts';
import { ShoppingPick } from '../../src/domain/ShoppingPick.ts';

const units = [
  { id: 'g', name: 'gramme', abbreviation: 'g' },
  { id: 'L', name: 'litre', abbreviation: 'L' },
  { id: 'cs', name: 'cuillère à soupe', abbreviation: 'c.s.' },
  { id: 'gousse', name: 'gousse', abbreviation: 'gousse' },
  { id: 'boite', name: 'boîte', abbreviation: 'boîte' },
];

const cases: [string, number | undefined, string | undefined, string][] = [
  ['200 g farine', 200, 'g', 'farine'],
  ['200g de farine', 200, 'g', 'farine'],
  ['1,5 L de lait', 1.5, 'L', 'lait'],
  ['2 gousses d’ail', 2, 'gousse', 'ail'],
  ['2 boites de tomates', 2, 'boite', 'tomates'],
  ['3 cs huile', 3, 'cs', 'huile'],
  ['1/2 citron', 0.5, undefined, 'citron'],
  ['3 oeufs', 3, undefined, 'oeufs'],
  ['gousses', undefined, undefined, 'gousses'],
  ['Lait', undefined, undefined, 'Lait'],
  ['', undefined, undefined, ''],
];

for (const [text, quantity, unit, name] of cases) {
  Deno.test(`saisie « ${text} »`, () => {
    const entry = new ProductEntry(text, units);
    assertEquals([entry.Quantity(), entry.UnitId(), entry.ProductName()], [quantity, unit, name]);
  });
}

Deno.test('un nouveau produit prend une majuscule', () => {
  assertEquals(new ProductEntry('200 g farine de riz', units).NewProductName(), 'Farine de riz');
});

Deno.test('la recherche ignore accents, ligatures et pluriel', () => {
  assertEquals(new SearchText('œufs').Names('Oeuf'), true);
  assertEquals(new SearchText('poireaux').Names('Poireau'), true);
  assertEquals(new SearchText('creme').IsWithin('Crème fraîche'), true);
  assertEquals(new SearchText('riz').Names('ri'), false);
});

Deno.test('le catalogue propose le nom exact, puis ceux qui commencent pareil', () => {
  const names = ['Farine de châtaigne', 'Pain à la farine', 'Farine'].map((name) => ({ name }));
  assertEquals(new ProductCatalog(names).Matches('farines', 3).map((product) => product.name), [
    'Farine', 'Farine de châtaigne', 'Pain à la farine',
  ]);
  assertEquals(new ProductCatalog(names).Named('FARINES')?.name, 'Farine');
  assertEquals(new ProductCatalog(names).Matches(' ', 3), []);
});

Deno.test('une recette ne propose que des produits alimentaires', () => {
  const products = [
    { name: 'Savon de Marseille', aisles: { is_food: false } },
    { name: 'Saumon', aisles: { is_food: true } },
  ];
  const names = (foodOnly: boolean) => new ProductChoice(products, foodOnly).Matches('sa', 5).map((product) => product.name);
  assertEquals([names(true), names(false)], [['Saumon'], ['Saumon', 'Savon de Marseille']]);
  assertEquals(new ProductChoice(products, true).Refused('savon de marseille')?.name, 'Savon de Marseille');
  assertEquals([new ProductChoice(products, false).Refused('savon de marseille'), new ProductChoice(products, true).Refused('saumon')], [undefined, undefined]);
});

Deno.test('les ingrédients de la semaine sont additionnés par produit et rangés par rayon', () => {
  const gram = { abbreviation: 'g', name: 'gramme' };
  const row = (id: string, aisle_id: string, quantity: number | null, unit: unknown = null) =>
    ({ product_id: id, quantity, units: unit, shopping_products: { id, name: id, aisle_id } });
  const dishes = [
    { recipe: { ingredients: [row('Riz', 'sec', 200, gram), row('Oignon', 'frais', 1), row('Sel', 'sec', null)], recipe_bases: [] }, factor: 0.5 },
    { recipe: { ingredients: [row('Riz', 'sec', 100, gram), row('Riz', 'sec', 1)], recipe_bases: [] }, factor: 5 },
  ];
  const aisles = [{ id: 'frais', name: 'Frais' }, { id: 'vide', name: 'Vide' }, { id: 'sec', name: 'Sec' }];
  const needed = new NeededIngredients(new NeededBases(dishes as never).Lines(), aisles as never).Aisles();
  assertEquals(needed.map((aisle) => [aisle.name, ...aisle.products.map((product) => `${product.name} ${product.amount}`)]), [
    ['Frais', 'Oignon 0,5'],
    ['Sec', 'Riz 600 g + 5', 'Sel '],
  ]);
});

Deno.test('ce qui est toujours à la maison est décoché, sauf choix contraire', () => {
  const product = (id: string, is_always_home: boolean) => ({
    product_id: id, quantity: 1, units: null, shopping_products: { id, name: id, aisle_id: 'sec', is_always_home },
  });
  const dishes = [{ recipe: { ingredients: [product('Sel', true), product('Orzo', false), product('Riz', true)], recipe_bases: [] }, factor: 1 }];
  const needed = new NeededIngredients(new NeededBases(dishes as never).Lines(), [{ id: 'sec', name: 'Sec' }] as never).Aisles();
  assertEquals([new ShoppingPick(needed).Count(), new ShoppingPick(needed).Excluded()], [1, ['Riz', 'Sel']]);
  assertEquals(new ShoppingPick(needed, { Sel: true, Orzo: false }).Excluded(), ['Orzo', 'Riz']);
});

Deno.test('les quantités suivent le nombre de personnes', () => {
  assertEquals(new Quantity(75, 'g').Scaled(4 / 10).Label(), '30 g');
  assertEquals(new Quantity(1).Scaled(1 / 3).Label(), '0,33');
  assertEquals(new Quantity(500, 'g').Scaled(4 / 3).Label(), '667 g');
  assertEquals(new Quantity(22.5, 'cl').Scaled(1).Label(), '22,5 cl');
  assertEquals(new Quantity(null, 'g').Scaled(2).Label(), '');
  assertEquals([new Quantity(1).Decreased(), new Quantity(75).Decreased(), new Quantity(50).Increased()], [1, 50, 75]);
  assertEquals(new Quantity(0.5).Decreased(), 0.5);
});

Deno.test('les durées se lisent en heures', () => {
  assertEquals([45, 60, 65].map((minutes) => new Duration(minutes).Label()), ['45 min', '1 h', '1 h 05']);
});

Deno.test('le régime dépend du produit le moins restrictif', () => {
  const aisles = [
    { id: 'v', name: 'Viande' }, { id: 'p', name: 'Poisson et fruits de mer' },
    { id: 'c', name: 'Crèmerie' }, { id: 'f', name: 'Fruits et légumes' },
  ];
  const scale = new DietScale(aisles);
  const product = (name: string, aisle_id: string) => ({ id: name, name, aisle_id });
  assertEquals(scale.Of([product('Carotte', 'f')]), 'vegan');
  assertEquals(scale.Of([product('Carotte', 'f'), product('Oeuf', 'f')]), 'vegetarian');
  assertEquals(scale.Of([product('Lait', 'c'), product('Saumon', 'p')]), 'pescetarian');
  assertEquals(scale.Of([product('Saumon', 'p'), product('Lardons', 'v')]), 'none');
  assertEquals([scale.Accepts('vegetarian', 'vegan'), scale.Accepts('vegetarian', 'none')], [true, false]);
});

Deno.test('une recette est de saison si tous ses produits à saison le sont', () => {
  const seasons = new Seasons([
    { id: 'poire', product_seasons: [{ month: 12 }] },
    { id: 'fraise', product_seasons: [{ month: 6 }] },
    { id: 'sel', product_seasons: [] },
  ], 12);
  const ingredients = (...ids: string[]) => ids.map((product_id) => ({ product_id }));
  assertEquals([ingredients('poire', 'sel'), ingredients('poire', 'fraise'), ingredients('sel')].map((rows) => seasons.AreInSeason(rows)), [true, false, true]);
});

Deno.test('la semaine commence le lundi et passe les changements de mois et d’heure', () => {
  const week = new CurrentWeek(new Date(2026, 11, 29)).Week();
  assertEquals([week.Monday(), week.Label(), week.Days()[6]], ['2026-12-28', '28 déc. au 3 janv.', '2027-01-03']);
  assertEquals(new PlanningWeek('2026-10-19').Moved(1).Monday(), '2026-10-26');
  assertEquals(new PlanningWeek('2026-03-23').Days()[6], '2026-03-29');
  assertEquals(new CurrentWeek(new Date(2026, 5, 14)).Week().Monday(), '2026-06-08');
});

Deno.test('après un choix, on passe à la prochaine case vide', () => {
  const slots = new WeekSlots(['a', 'b', 'c'], ['a', 'c']);
  assertEquals([slots.FirstEmpty(), slots.EmptyAfter('a'), slots.EmptyAfter('b')], ['lunch', 'b', 'lunch']);
  assertEquals(new WeekSlots(['a'], ['a', 'lunch']).EmptyAfter('a'), undefined);
});

Deno.test('le cookie perd deux bouchées par quart de liste', () => {
  assertEquals([[0, 8], [1, 8], [4, 8], [8, 8], [0, 0]].map(([done, total]) => new BiteMarks(done, total).Visible().length), [0, 2, 4, 8, 0]);
});

const fakePhone = (saved: Record<string, string> = {}) => ({
  getItem: (key: string) => saved[key] ?? null,
  setItem: (key: string, value: string) => { saved[key] = value; },
});
const at = (time: string) => new Date(`2027-01-04T${time}:00`);
const recipe = '/recipes/f26d3996-d7cf-4358-996f-fabbd72e8a64';

Deno.test('l’app rouvre le dernier écran, même longtemps après', () => {
  const phone = fakePhone();
  assertEquals(new LastPlace(phone, at('08:00')).Path(), '/recipes');
  new LastPlace(phone, at('08:00')).Keep('/shopping');
  assertEquals(new LastPlace(phone, at('23:00')).Path(), '/shopping');
});

Deno.test('l’app rouvre une recette pendant quatre heures', () => {
  const phone = fakePhone();
  new LastPlace(phone, at('17:00')).Keep(recipe);
  assertEquals(new LastPlace(phone, at('20:59')).Path(), recipe);
  assertEquals(new LastPlace(phone, at('21:00')).Path(), '/recipes');
});

Deno.test('l’app ne rouvre ni une modification, ni une adresse inconnue', () => {
  const phone = fakePhone();
  new LastPlace(phone, at('17:00')).Keep(recipe);
  for (const path of [`${recipe}/edit`, '/recipes/new', '/profile', '/']) new LastPlace(phone, at('17:05')).Keep(path);
  assertEquals(new LastPlace(phone, at('17:10')).Path(), recipe);
  assertEquals(new LastPlace(fakePhone({ 'cooky.place': '1 https://ailleurs.be' }), at('17:00')).Path(), '/recipes');
});
