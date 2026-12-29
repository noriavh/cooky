-- L'ajout de la semaine aux courses peut laisser de côté des produits déjà à la maison.
DROP FUNCTION public.shop_week(jsonb, jsonb);

-- p_days : [{"date", "servings"}] ; p_lunch : {"week_start", "servings"} ou NULL ; p_excluded : produits à ne pas ajouter
CREATE FUNCTION public.shop_week(p_days jsonb, p_lunch jsonb DEFAULT NULL, p_excluded uuid[] DEFAULT '{}')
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
  WHERE ingredients.product_id <> ALL (coalesce(p_excluded, '{}'));

  RETURN public.add_shopping_items(coalesce(items, '[]'));
END;
$$;

REVOKE ALL ON FUNCTION public.shop_week(jsonb, jsonb, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_week(jsonb, jsonb, uuid[]) TO authenticated;
