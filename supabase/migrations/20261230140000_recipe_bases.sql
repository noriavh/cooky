-- Une recette peut contenir d'autres recettes, ses bases : pâte à pizza, pesto, houmous.
-- Les étapes des bases viennent avant celles de la recette, dans l'ordre choisi.

-- 1. Ce que donne une base, et le produit tout fait qui la remplace.
ALTER TABLE public.recipes
  ADD COLUMN yield_quantity numeric CHECK (yield_quantity > 0),
  ADD COLUMN yield_unit text CHECK (yield_unit = btrim(yield_unit) AND yield_unit <> ''),
  ADD COLUMN ready_product_id uuid REFERENCES public.shopping_products(id),
  ADD COLUMN ready_quantity numeric CHECK (ready_quantity > 0),
  ADD COLUMN ready_unit_id uuid REFERENCES public.units(id);
CREATE INDEX recipes_ready_product_id_idx ON public.recipes (ready_product_id);

COMMENT ON COLUMN public.recipes.yield_quantity IS 'Ce que donne une base, par exemple 4 pâtons ; NULL : le nombre de personnes';
COMMENT ON COLUMN public.recipes.ready_quantity IS 'Quantité du produit tout fait qui remplace toute la recette';

-- 2. Une unité mesurée s'achète à la quantité exacte, les autres par nombre entier.
ALTER TABLE public.units ADD COLUMN is_measured boolean NOT NULL DEFAULT false;
UPDATE public.units SET is_measured = true WHERE name IN ('gramme', 'kilogramme', 'millilitre', 'centilitre', 'litre');

-- 3. Titres dans les étapes.
ALTER TABLE public.steps ADD COLUMN is_title boolean NOT NULL DEFAULT false;

-- 4. Bases d'une recette. quantity : ce qu'il en faut, dans l'unité de la base, pour les personnes de la recette.
CREATE TABLE public.recipe_bases (
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  base_id uuid NOT NULL REFERENCES public.recipes(id),
  quantity numeric NOT NULL CHECK (quantity > 0),
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (recipe_id, base_id)
);
CREATE INDEX recipe_bases_base_id_idx ON public.recipe_bases (base_id);

ALTER TABLE public.recipe_bases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.recipe_bases FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recipe_bases TO authenticated;
CREATE POLICY "Household members" ON public.recipe_bases FOR ALL TO authenticated
USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()));

CREATE FUNCTION public.refuse_nested_base()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  recipe public.recipes;
  base public.recipes;
BEGIN
  SELECT * INTO recipe FROM public.recipes WHERE id = NEW.recipe_id;
  SELECT * INTO base FROM public.recipes WHERE id = NEW.base_id;
  IF recipe.id = base.id THEN
    RAISE EXCEPTION '« % » ne peut pas se contenir elle-même.', recipe.title;
  END IF;
  IF recipe.recipe_type = 'base' THEN
    RAISE EXCEPTION '« % » est une base : elle ne peut pas en contenir d''autres.', recipe.title;
  END IF;
  IF EXISTS (SELECT 1 FROM public.recipe_bases WHERE recipe_id = base.id) THEN
    RAISE EXCEPTION '« % » contient déjà des bases : elle ne peut pas servir de base.', base.title;
  END IF;
  IF EXISTS (SELECT 1 FROM public.recipe_bases WHERE base_id = recipe.id) THEN
    RAISE EXCEPTION '« % » sert déjà de base à une autre recette : elle ne peut pas en contenir.', recipe.title;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.refuse_base_with_bases()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.recipe_bases WHERE recipe_id = NEW.id) THEN
    RAISE EXCEPTION '« % » contient des bases : elle ne peut pas devenir une base.', NEW.title;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.refuse_used_base_deletion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  users text;
BEGIN
  SELECT string_agg('« ' || recipe.title || ' »', ', ' ORDER BY recipe.title) INTO users
  FROM public.recipe_bases AS link JOIN public.recipes AS recipe ON recipe.id = link.recipe_id
  WHERE link.base_id = OLD.id;
  IF users IS NOT NULL THEN
    RAISE EXCEPTION 'Elle sert de base à % : retire-la d''abord.', users;
  END IF;
  RETURN OLD;
END;
$$;

CREATE FUNCTION public.refuse_non_food_ready_product()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  refused record;
BEGIN
  SELECT product.name, aisle.name AS aisle INTO refused
  FROM public.shopping_products AS product JOIN public.aisles AS aisle ON aisle.id = product.aisle_id
  WHERE product.id = NEW.ready_product_id AND NOT aisle.is_food;
  IF FOUND THEN
    RAISE EXCEPTION '« % » est au rayon « % », qui n''est pas alimentaire : il ne peut pas remplacer une recette.', refused.name, refused.aisle;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER recipe_bases_one_level AFTER INSERT OR UPDATE ON public.recipe_bases
FOR EACH ROW EXECUTE FUNCTION public.refuse_nested_base();

CREATE TRIGGER recipes_base_without_bases AFTER UPDATE OF recipe_type ON public.recipes
FOR EACH ROW WHEN (NEW.recipe_type = 'base') EXECUTE FUNCTION public.refuse_base_with_bases();

CREATE TRIGGER recipes_used_as_base_stay BEFORE DELETE ON public.recipes
FOR EACH ROW EXECUTE FUNCTION public.refuse_used_base_deletion();

CREATE TRIGGER recipes_ready_product_food_only BEFORE INSERT OR UPDATE OF ready_product_id ON public.recipes
FOR EACH ROW EXECUTE FUNCTION public.refuse_non_food_ready_product();

-- 5. Un produit tout fait compte comme un ingrédient : il reste alimentaire.
CREATE FUNCTION public.recipes_with_product(p_product_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT recipe_id FROM public.ingredients WHERE product_id = p_product_id
  UNION
  SELECT id FROM public.recipes WHERE ready_product_id = p_product_id
$$;

CREATE OR REPLACE FUNCTION public.refuse_non_food_move()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  used integer;
BEGIN
  IF EXISTS (SELECT 1 FROM public.aisles WHERE id = NEW.aisle_id AND NOT is_food) THEN
    SELECT count(*) INTO used FROM public.recipes_with_product(NEW.id);
    IF used > 0 THEN
      RAISE EXCEPTION '« % » sert dans % recette(s) : il doit rester dans un rayon alimentaire.', NEW.name, used;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.refuse_non_food_aisle()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  used integer;
BEGIN
  SELECT count(*) INTO used FROM public.shopping_products AS product
  WHERE product.aisle_id = NEW.id AND EXISTS (SELECT 1 FROM public.recipes_with_product(product.id));
  IF used > 0 THEN
    RAISE EXCEPTION '% produit(s) du rayon « % » servent dans des recettes : il doit rester alimentaire.', used, NEW.name;
  END IF;
  RETURN NEW;
END;
$$;

-- 6. Enregistrement d'une recette.
-- p_steps : ["une étape", {"title": "un titre"}] ; p_bases : [{"base_id", "quantity"}]
DROP FUNCTION public.save_recipe(uuid, jsonb, jsonb, jsonb, uuid[]);
CREATE FUNCTION public.save_recipe(
  p_recipe_id uuid,
  p_fields jsonb,
  p_ingredients jsonb DEFAULT NULL,
  p_steps jsonb DEFAULT NULL,
  p_tag_ids uuid[] DEFAULT NULL,
  p_bases jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  saved public.recipes;
  saved_id uuid;
BEGIN
  IF p_recipe_id IS NOT NULL THEN
    SELECT * INTO saved FROM public.recipes WHERE id = p_recipe_id;
  ELSE
    saved := jsonb_populate_record(
      NULL::public.recipes,
      '{"recipe_type": "plat", "difficulty": "moyen", "price_level": "2", "servings": 4, "diet": "none"}'::jsonb
    );
  END IF;

  saved := jsonb_populate_record(saved, p_fields);

  IF p_bases IS NOT NULL THEN
    DELETE FROM public.recipe_bases WHERE recipe_id = p_recipe_id;
  END IF;

  IF p_recipe_id IS NULL THEN
    INSERT INTO public.recipes (
      created_by, title, description, image_url, recipe_type, difficulty, price_level,
      prep_time, cook_time, servings, origin_id, source_url, diet,
      yield_quantity, yield_unit, ready_product_id, ready_quantity, ready_unit_id
    )
    VALUES (
      auth.uid(), saved.title, saved.description, saved.image_url, saved.recipe_type, saved.difficulty, saved.price_level,
      saved.prep_time, saved.cook_time, saved.servings, saved.origin_id, saved.source_url, saved.diet,
      saved.yield_quantity, saved.yield_unit, saved.ready_product_id, saved.ready_quantity, saved.ready_unit_id
    )
    RETURNING id INTO saved_id;
  ELSE
    UPDATE public.recipes SET
      title = saved.title,
      description = saved.description,
      image_url = saved.image_url,
      recipe_type = saved.recipe_type,
      difficulty = saved.difficulty,
      price_level = saved.price_level,
      prep_time = saved.prep_time,
      cook_time = saved.cook_time,
      servings = saved.servings,
      origin_id = saved.origin_id,
      source_url = saved.source_url,
      diet = saved.diet,
      yield_quantity = saved.yield_quantity,
      yield_unit = saved.yield_unit,
      ready_product_id = saved.ready_product_id,
      ready_quantity = saved.ready_quantity,
      ready_unit_id = saved.ready_unit_id
    WHERE id = p_recipe_id
    RETURNING id INTO saved_id;

    IF saved_id IS NULL THEN
      RAISE EXCEPTION 'Recette introuvable, ou tu n''as pas le droit de la modifier' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF p_ingredients IS NOT NULL THEN
    DELETE FROM public.ingredients WHERE recipe_id = saved_id;
    INSERT INTO public.ingredients (recipe_id, product_id, quantity, unit_id, position)
    SELECT saved_id, (item ->> 'product_id')::uuid, (item ->> 'quantity')::numeric, (item ->> 'unit_id')::uuid, (rank - 1)::integer
    FROM jsonb_array_elements(p_ingredients) WITH ORDINALITY AS entries(item, rank);
  END IF;

  IF p_steps IS NOT NULL THEN
    DELETE FROM public.steps WHERE recipe_id = saved_id;
    INSERT INTO public.steps (recipe_id, content, is_title, position)
    SELECT saved_id, CASE WHEN jsonb_typeof(step) = 'object' THEN step ->> 'title' ELSE step #>> '{}' END, jsonb_typeof(step) = 'object', (rank - 1)::integer
    FROM jsonb_array_elements(p_steps) WITH ORDINALITY AS entries(step, rank);
  END IF;

  IF p_tag_ids IS NOT NULL THEN
    DELETE FROM public.recipe_tags WHERE recipe_id = saved_id;
    INSERT INTO public.recipe_tags (recipe_id, tag_id)
    SELECT DISTINCT saved_id, tag_id FROM unnest(p_tag_ids) AS chosen(tag_id);
  END IF;

  IF p_bases IS NOT NULL THEN
    INSERT INTO public.recipe_bases (recipe_id, base_id, quantity, position)
    SELECT saved_id, (link ->> 'base_id')::uuid, (link ->> 'quantity')::numeric, (rank - 1)::integer
    FROM jsonb_array_elements(p_bases) WITH ORDINALITY AS entries(link, rank);
  END IF;

  RETURN saved_id;
END;
$$;

-- 7. Courses de la semaine, bases comprises.
-- p_excluded : produits à ne pas ajouter ; NULL laisse de côté ceux qui sont toujours à la maison
-- p_bought : bases achetées toutes faites ; les autres ajoutent leurs ingrédients
DROP FUNCTION public.shop_week(jsonb, jsonb, uuid[]);
CREATE FUNCTION public.shop_week(
  p_days jsonb,
  p_lunch jsonb DEFAULT NULL,
  p_excluded uuid[] DEFAULT NULL,
  p_bought uuid[] DEFAULT NULL
)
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
    SELECT recipes.id, served.servings / coalesce(nullif(recipes.servings, 0), 4) AS factor
    FROM (SELECT * FROM days UNION ALL SELECT * FROM lunch) AS served
    JOIN public.recipes ON recipes.id = served.recipe_id
  ), bases AS (
    SELECT base.id, base.ready_product_id, base.ready_unit_id, base.ready_quantity,
           sum(link.quantity * dishes.factor) / coalesce(base.yield_quantity, nullif(base.servings, 0), 4) AS factor,
           base.ready_product_id IS NOT NULL AND base.id = ANY (coalesce(p_bought, '{}')) AS is_bought
    FROM dishes
    JOIN public.recipe_bases AS link ON link.recipe_id = dishes.id
    JOIN public.recipes AS base ON base.id = link.base_id
    GROUP BY base.id
  ), made AS (
    SELECT id, factor FROM dishes
    UNION ALL
    SELECT id, factor FROM bases WHERE NOT is_bought
  ), needed AS (
    SELECT ingredients.product_id, ingredients.unit_id, ingredients.quantity * made.factor AS quantity
    FROM made JOIN public.ingredients ON ingredients.recipe_id = made.id
    UNION ALL
    SELECT bases.ready_product_id, bases.ready_unit_id,
           CASE WHEN unit.is_measured THEN bases.ready_quantity * bases.factor
                ELSE ceil(round(bases.ready_quantity * bases.factor, 3)) END
    FROM bases LEFT JOIN public.units AS unit ON unit.id = bases.ready_unit_id
    WHERE bases.is_bought
  )
  SELECT jsonb_agg(jsonb_build_object('product_id', needed.product_id, 'unit_id', needed.unit_id, 'quantity', needed.quantity)) INTO items
  FROM needed
  JOIN public.shopping_products AS product ON product.id = needed.product_id
  WHERE CASE WHEN p_excluded IS NULL THEN NOT product.is_always_home ELSE product.id <> ALL (p_excluded) END;

  RETURN public.add_shopping_items(coalesce(items, '[]'));
END;
$$;

-- 8. Fusion de produits : le produit tout fait suit.
CREATE OR REPLACE FUNCTION public.product_merge_impact(p_source_id uuid, p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  source public.shopping_products;
  target public.shopping_products;
  source_months jsonb;
  target_months jsonb;
BEGIN
  IF NOT public.is_member() THEN
    RAISE EXCEPTION 'connexion requise' USING ERRCODE = '42501';
  END IF;
  IF p_source_id = p_target_id THEN
    RAISE EXCEPTION 'Un produit ne peut pas être fusionné avec lui-même';
  END IF;

  SELECT * INTO source FROM public.shopping_products WHERE id = p_source_id;
  SELECT * INTO target FROM public.shopping_products WHERE id = p_target_id;
  IF source.id IS NULL OR target.id IS NULL THEN
    RAISE EXCEPTION 'L''un des deux produits est introuvable';
  END IF;

  SELECT coalesce(jsonb_agg(month ORDER BY month), '[]') INTO source_months FROM public.product_seasons WHERE product_id = source.id;
  SELECT coalesce(jsonb_agg(month ORDER BY month), '[]') INTO target_months FROM public.product_seasons WHERE product_id = target.id;

  RETURN jsonb_build_object(
    'source', public.product_merge_side(source),
    'target', public.product_merge_side(target),
    'recipes', (SELECT count(*) FROM public.recipes_with_product(source.id)),
    'shopping_items', (SELECT count(*) FROM public.shopping_list_items WHERE product_id = source.id),
    'essentials', (SELECT count(*) FROM public.essential_products WHERE product_id = source.id),
    'source_months', source_months,
    'target_months', target_months,
    'months_copied', target_months = '[]' AND source_months <> '[]'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.merge_products(p_merge_id uuid, p_deleted_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  merge public.product_merges;
  source_name text;
BEGIN
  SELECT * INTO merge FROM public.product_merges WHERE id = p_merge_id AND requested_by = auth.uid() FOR UPDATE;
  IF merge.id IS NULL THEN
    RAISE EXCEPTION 'Aucun aperçu de fusion à ton nom avec cet identifiant : faire d''abord un aperçu';
  END IF;
  IF merge.merged_at IS NOT NULL THEN
    RAISE EXCEPTION 'Cette fusion a déjà été faite';
  END IF;
  IF merge.created_at < now() - interval '15 minutes' THEN
    RAISE EXCEPTION 'L''aperçu a plus de 15 minutes : en refaire un et redemander confirmation';
  END IF;

  source_name := merge.impact #>> '{source,name}';
  IF p_deleted_name IS DISTINCT FROM source_name THEN
    RAISE EXCEPTION 'Le produit qui sera supprimé est « % », pas « % »', source_name, p_deleted_name;
  END IF;

  PERFORM 1 FROM public.shopping_products WHERE id IN (merge.source_id, merge.target_id) ORDER BY id FOR UPDATE;
  IF public.product_merge_impact(merge.source_id, merge.target_id) <> merge.impact THEN
    RAISE EXCEPTION 'Les produits ou leur utilisation ont changé depuis l''aperçu : en refaire un et redemander confirmation';
  END IF;

  UPDATE public.product_merges SET merged_at = now(), backup = jsonb_build_object(
    'product', (SELECT to_jsonb(p) FROM public.shopping_products p WHERE p.id = merge.source_id),
    'ingredients', (SELECT coalesce(jsonb_agg(to_jsonb(i)), '[]') FROM public.ingredients i WHERE i.product_id = merge.source_id),
    'ready_in_recipes', (SELECT coalesce(jsonb_agg(r.id), '[]') FROM public.recipes r WHERE r.ready_product_id = merge.source_id),
    'shopping_items', (SELECT coalesce(jsonb_agg(to_jsonb(s)), '[]') FROM public.shopping_list_items s WHERE s.product_id = merge.source_id),
    'essentials', (SELECT coalesce(jsonb_agg(to_jsonb(e)), '[]') FROM public.essential_products e WHERE e.product_id = merge.source_id),
    'seasons', (SELECT coalesce(jsonb_agg(to_jsonb(m)), '[]') FROM public.product_seasons m WHERE m.product_id = merge.source_id),
    'journal_items', (SELECT coalesce(jsonb_agg(to_jsonb(j)), '[]') FROM public.journal_meal_items j WHERE j.product_id = merge.source_id)
  ) WHERE id = merge.id;

  UPDATE public.ingredients SET product_id = merge.target_id WHERE product_id = merge.source_id;
  UPDATE public.recipes SET ready_product_id = merge.target_id WHERE ready_product_id = merge.source_id;

  INSERT INTO public.shopping_list_items AS item (product_id, unit_id, quantity, checked)
  SELECT merge.target_id, unit_id, quantity, checked FROM public.shopping_list_items WHERE product_id = merge.source_id
  ON CONFLICT ON CONSTRAINT shopping_list_items_product_unit_key DO UPDATE SET
    quantity = coalesce(item.quantity + excluded.quantity, item.quantity, excluded.quantity),
    checked = item.checked AND excluded.checked;

  INSERT INTO public.essential_products (product_id, unit_id, quantity)
  SELECT merge.target_id, unit_id, quantity FROM public.essential_products WHERE product_id = merge.source_id
  ON CONFLICT (product_id) DO NOTHING;

  UPDATE public.journal_meal_items j SET product_id = merge.target_id
  WHERE j.product_id = merge.source_id AND NOT EXISTS (
    SELECT 1 FROM public.journal_meal_items kept WHERE kept.product_id = merge.target_id AND kept.meal_id = j.meal_id
  );
  DELETE FROM public.journal_meal_items WHERE product_id = merge.source_id;

  IF (merge.impact ->> 'months_copied')::boolean THEN
    UPDATE public.product_seasons SET product_id = merge.target_id WHERE product_id = merge.source_id;
  END IF;

  DELETE FROM public.shopping_products WHERE id = merge.source_id;
  RETURN merge.impact || jsonb_build_object('merge_id', merge.id);
END;
$$;

REVOKE ALL ON FUNCTION
  public.refuse_nested_base(), public.refuse_base_with_bases(), public.refuse_used_base_deletion(),
  public.refuse_non_food_ready_product()
FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION
  public.recipes_with_product(uuid), public.save_recipe(uuid, jsonb, jsonb, jsonb, uuid[], jsonb),
  public.shop_week(jsonb, jsonb, uuid[], uuid[])
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.recipes_with_product(uuid), public.save_recipe(uuid, jsonb, jsonb, jsonb, uuid[], jsonb),
  public.shop_week(jsonb, jsonb, uuid[], uuid[])
TO authenticated;
