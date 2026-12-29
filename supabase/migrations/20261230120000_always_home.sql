-- Un produit toujours à la maison est décoché d'office quand une recette ou la semaine s'ajoute aux courses.
ALTER TABLE public.shopping_products ADD COLUMN is_always_home boolean NOT NULL DEFAULT false;

UPDATE public.shopping_products SET is_always_home = true WHERE lower(name) IN (
  'sel', 'fleur de sel', 'gros sel', 'poivre', 'paprika', 'paprika fumé', 'cumin', 'curry', 'origan', 'thym', 'romarin',
  'ail en poudre', 'coriandre en poudre', 'curcuma en poudre', 'gingembre en poudre', 'noix de muscade',
  'flocons de piment', 'ras el hanout', 'safran', 'piment',
  'huile d''olive', 'huile de tournesol', 'huile de sésame', 'huile d''arachide', 'vinaigre balsamique', 'vinaigre de vin',
  'moutarde', 'mayonnaise', 'sauce soja', 'sauce sriracha',
  'farine', 'maïzena', 'fécule de maïs', 'sucre', 'sucre en poudre', 'sucre roux', 'cassonade', 'sucre vanillé',
  'levure chimique', 'bouillon de légume', 'bouillon cube', 'miel', 'riz', 'pâtes',
  'ail', 'beurre', 'eau'
);

-- p_excluded : produits à ne pas ajouter ; NULL laisse de côté ceux qui sont toujours à la maison
CREATE OR REPLACE FUNCTION public.shop_week(p_days jsonb, p_lunch jsonb DEFAULT NULL, p_excluded uuid[] DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  items jsonb;
BEGIN
  WITH days AS (
    UPDATE public.planned_dishes AS dish SET shopped_at = now()
    FROM jsonb_array_elements(p_days) AS wanted
    WHERE dish.date = (wanted ->> 'date')::date AND dish.recipe_id IS NOT NULL AND dish.shopped_at IS NULL
    RETURNING dish.recipe_id, (wanted ->> 'servings')::numeric AS servings
  ), lunch AS (
    UPDATE public.weekly_lunches SET shopped_at = now()
    WHERE week_start = (p_lunch ->> 'week_start')::date AND recipe_id IS NOT NULL AND shopped_at IS NULL
    RETURNING recipe_id, (p_lunch ->> 'servings')::numeric AS servings
  ), dishes AS (
    SELECT * FROM days UNION ALL SELECT * FROM lunch
  )
  SELECT jsonb_agg(jsonb_build_object(
    'product_id', ingredients.product_id,
    'unit_id', ingredients.unit_id,
    'quantity', ingredients.quantity * dishes.servings / coalesce(nullif(recipes.servings, 0), 4)
  )) INTO items
  FROM dishes
  JOIN public.recipes ON recipes.id = dishes.recipe_id
  JOIN public.ingredients ON ingredients.recipe_id = recipes.id
  JOIN public.shopping_products AS product ON product.id = ingredients.product_id
  WHERE CASE WHEN p_excluded IS NULL THEN NOT product.is_always_home ELSE product.id <> ALL (p_excluded) END;

  RETURN public.add_shopping_items(coalesce(items, '[]'));
END;
$$;
