-- Cooky passe d'une application multi-familles à un seul foyer (docs/cahier-des-charges.md).
-- Les membres du foyer sont les membres de l'unique famille existante.
-- Aucun compte n'est supprimé ici : les autres comptes perdent seulement leur profil, donc leur accès.

DO $$
BEGIN
  IF (SELECT count(*) FROM public.families) > 1 THEN
    RAISE EXCEPTION 'Plusieurs familles existent : impossible de savoir laquelle devient le foyer';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles) AND NOT EXISTS (SELECT 1 FROM public.family_members) THEN
    RAISE EXCEPTION 'Aucun membre de famille : la migration retirerait l''accès à tout le monde';
  END IF;
END;
$$;

CREATE TEMP TABLE household ON COMMIT DROP AS
SELECT user_id AS id FROM public.family_members;

CREATE FUNCTION pg_temp.product_key(name text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT translate(replace(lower(btrim(name)), 'œ', 'oe'), 'àâäéèêëîïôöùûüç’', 'aaaeeeeiioouuuc''')
$$;

-- 1. Anciens droits d'accès : tout est remplacé à la fin.
DO $$
DECLARE
  policy record;
BEGIN
  FOR policy IN SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname = 'public'
       OR (schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE '%recipe images')
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', policy.policyname, policy.schemaname, policy.tablename);
  END LOOP;
END;
$$;

DROP FUNCTION public.handle_new_user() CASCADE;
DROP FUNCTION public.notify_on_cookier_accepted() CASCADE;
DROP FUNCTION public.notify_on_recipe_sharing() CASCADE;
DROP FUNCTION public.merge_products(uuid, text);
DROP FUNCTION public.preview_product_merge(uuid, uuid);
DROP FUNCTION public.product_merge_impact(uuid, uuid);
DROP FUNCTION public.product_merge_side(public.shopping_products);
DROP FUNCTION public.save_recipe(uuid, jsonb, jsonb, jsonb, uuid[]);

-- 2. Recettes : toutes communes, et indépendantes du compte qui les a créées.
-- Non reprises : la recette d'essai « HTG » et une copie de « Gratin de pâtes champignons poireaux ».
DELETE FROM public.recipes WHERE id IN (
  '89cebc3e-bc32-42ee-8029-59a5e3f4f70d',
  '3f1239a6-a01d-4ec8-8c01-eb54c413b5d9'
) AND owner_id NOT IN (SELECT id FROM household);

ALTER TABLE public.recipes DROP CONSTRAINT recipes_owner_id_fkey;
ALTER TABLE public.recipes RENAME COLUMN owner_id TO created_by;
ALTER TABLE public.recipes ALTER COLUMN created_by DROP NOT NULL;
UPDATE public.recipes SET created_by = NULL WHERE created_by NOT IN (SELECT id FROM household);
ALTER TABLE public.recipes
  ADD CONSTRAINT recipes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL,
  DROP COLUMN family_id,
  DROP COLUMN copied_from_id,
  DROP COLUMN view_count;

-- 3. Données des autres comptes qui ne concernent pas le foyer.
DELETE FROM public.shopping_list_items WHERE family_id IS NULL AND user_id NOT IN (SELECT id FROM household);
DELETE FROM public.essential_products WHERE family_id IS NULL AND user_id NOT IN (SELECT id FROM household);
DELETE FROM public.tags WHERE created_by NOT IN (SELECT id FROM household)
  AND NOT EXISTS (SELECT 1 FROM public.recipe_tags WHERE tag_id = tags.id);

-- 4. Tout ingrédient devient un produit.
CREATE TEMP TABLE product_links (ingredient text, product text, aisle text) ON COMMIT DROP;
INSERT INTO product_links VALUES
  ('carrés frais léger ails et fines herbes', 'Carrés frais ail et fines herbes', 'Produits laitiers'),
  ('haché végan', 'Haché vegan', 'Viande'),
  ('Poulet cuisses avec peau', 'Cuisses de poulet', 'Viande'),
  ('Paprika fumé en poudre', 'Paprika fumé', 'Condiments et sauces'),
  ('Épices pour poulet', 'Épices pour poulet', 'Condiments et sauces'),
  ('Thym ou origan', 'Thym', 'Condiments et sauces'),
  ('Gros sel', 'Gros sel', 'Condiments et sauces'),
  ('Flocons de piment', 'Flocons de piment', 'Condiments et sauces'),
  ('sauce sriracha', 'Sauce sriracha', 'Condiments et sauces'),
  ('sauce tomate vodka', 'Sauce tomate vodka', 'Condiments et sauces'),
  ('Bourbon', 'Bourbon', 'Boissons'),
  ('Pommes de terre à frites', 'Pommes de terre', 'Fruits et légumes'),
  ('Cheddar râpé', 'Cheddar', 'Produits laitiers'),
  ('Vinaigre de Xérès', 'Vinaigre de Xérès', 'Condiments et sauces'),
  ('Vinaigre de vin blanc', 'Vinaigre de vin', 'Condiments et sauces'),
  ('Huile d''arachide', 'Huile d''arachide', 'Condiments et sauces'),
  ('Laitue iceberg', 'Laitue iceberg', 'Fruits et légumes'),
  ('Tomate', 'Tomates', 'Fruits et légumes'),
  ('Coriandre', 'Coriandre fraiche', 'Fruits et légumes'),
  ('Persil plat', 'Persil', 'Fruits et légumes'),
  ('Jaunes d''œufs', 'Oeuf', 'Crèmerie'),
  ('Jalapeño mariné', 'Jalapeño mariné', 'Conserves');

CREATE TEMP TABLE unlinked ON COMMIT DROP AS
SELECT source.id, source.origin,
       coalesce(link.product, btrim(source.name)) AS product,
       coalesce(link.aisle, 'Autres') AS aisle
FROM (
  SELECT id, 'ingredient' AS origin, name FROM public.ingredients WHERE product_id IS NULL
  UNION ALL
  SELECT id, 'shopping', name FROM public.shopping_list_items WHERE product_id IS NULL
) AS source
LEFT JOIN product_links AS link ON pg_temp.product_key(link.ingredient) = pg_temp.product_key(source.name);

INSERT INTO public.shopping_products (name, aisle_id)
SELECT DISTINCT ON (pg_temp.product_key(product)) upper(left(product, 1)) || substr(product, 2),
       (SELECT id FROM public.aisles WHERE name = unlinked.aisle)
FROM unlinked
WHERE NOT EXISTS (
  SELECT 1 FROM public.shopping_products
  WHERE pg_temp.product_key(shopping_products.name) = pg_temp.product_key(unlinked.product)
)
ORDER BY pg_temp.product_key(product);

CREATE TEMP TABLE product_by_key ON COMMIT DROP AS
SELECT DISTINCT ON (pg_temp.product_key(name)) pg_temp.product_key(name) AS key, id
FROM public.shopping_products ORDER BY pg_temp.product_key(name), user_id NULLS FIRST, created_at;

UPDATE public.ingredients SET product_id = product_by_key.id
FROM unlinked JOIN product_by_key ON product_by_key.key = pg_temp.product_key(unlinked.product)
WHERE unlinked.origin = 'ingredient' AND ingredients.id = unlinked.id;

UPDATE public.shopping_list_items SET product_id = product_by_key.id
FROM unlinked JOIN product_by_key ON product_by_key.key = pg_temp.product_key(unlinked.product)
WHERE unlinked.origin = 'shopping' AND shopping_list_items.id = unlinked.id;

-- 5. Produits de même nom : le plus utilisé reste, les autres lui cèdent leurs liens.
CREATE TEMP TABLE product_twins ON COMMIT DROP AS
SELECT id AS source_id, first_value(id) OVER same_name AS target_id
FROM (
  SELECT p.id, pg_temp.product_key(p.name) AS key, p.user_id, p.created_at,
         (SELECT count(*) FROM public.ingredients WHERE product_id = p.id) AS uses,
         (SELECT count(*) FROM public.product_seasons WHERE product_id = p.id) AS months
  FROM public.shopping_products AS p
) AS ranked
WINDOW same_name AS (PARTITION BY key ORDER BY uses DESC, months DESC, user_id NULLS FIRST, created_at, id);
DELETE FROM product_twins WHERE source_id = target_id;

UPDATE public.ingredients SET product_id = target_id FROM product_twins WHERE product_id = source_id;
UPDATE public.shopping_list_items SET product_id = target_id FROM product_twins WHERE product_id = source_id;
UPDATE public.essential_products SET product_id = target_id FROM product_twins WHERE product_id = source_id;
INSERT INTO public.product_seasons (product_id, month)
  SELECT DISTINCT target_id, month FROM public.product_seasons JOIN product_twins ON product_id = source_id
  ON CONFLICT (product_id, month) DO NOTHING;
INSERT INTO public.journal_meal_items (meal_id, product_id, source_recipe_id, created_at)
  SELECT meal_id, target_id, source_recipe_id, created_at FROM public.journal_meal_items JOIN product_twins ON product_id = source_id
  ON CONFLICT (meal_id, product_id) DO NOTHING;
DELETE FROM public.journal_meal_items USING product_twins WHERE product_id = source_id;
DELETE FROM public.shopping_products USING product_twins WHERE id = source_id;

-- Les produits personnels des autres comptes ne restent que s'ils servent encore.
DELETE FROM public.shopping_products AS p
WHERE p.family_id IS NULL AND p.user_id NOT IN (SELECT id FROM household)
  AND NOT EXISTS (SELECT 1 FROM public.ingredients WHERE product_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM public.shopping_list_items WHERE product_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM public.essential_products WHERE product_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM public.journal_meal_items WHERE product_id = p.id);

UPDATE public.shopping_products SET aisle_id = (SELECT id FROM public.aisles WHERE aisles.name = sorted.aisle)
FROM (VALUES
  ('Noix de pécan', 'Condiments et sauces'),
  ('Sirop de liège', 'Épicerie sucrée'),
  ('Bouillon de légume', 'Épicerie salée')
) AS sorted(product, aisle)
WHERE shopping_products.aisle_id IS NULL AND shopping_products.name = sorted.product;

UPDATE public.shopping_products SET
  name = btrim(name),
  aisle_id = coalesce(aisle_id, (SELECT id FROM public.aisles WHERE name = 'Autres'))
WHERE name <> btrim(name) OR aisle_id IS NULL;

ALTER TABLE public.shopping_products
  DROP CONSTRAINT shopping_products_user_id_name_key,
  DROP COLUMN user_id,
  DROP COLUMN family_id,
  ALTER COLUMN aisle_id SET NOT NULL,
  ADD CONSTRAINT shopping_products_name_check CHECK (name = btrim(name) AND name <> '');
CREATE UNIQUE INDEX shopping_products_name_key ON public.shopping_products (lower(name));

ALTER TABLE public.ingredients DROP COLUMN name, ALTER COLUMN product_id SET NOT NULL;

-- 6. Courses et essentiels : un produit par ligne.
CREATE TEMP TABLE shopping_twins ON COMMIT DROP AS
SELECT id, first_value(id) OVER line AS kept_id, sum(quantity) OVER (PARTITION BY product_id, unit_id) AS total
FROM public.shopping_list_items
WINDOW line AS (PARTITION BY product_id, unit_id ORDER BY checked, created_at, id);
UPDATE public.shopping_list_items AS item SET quantity = twin.total
  FROM shopping_twins AS twin WHERE twin.id = item.id AND twin.id = twin.kept_id;
DELETE FROM public.shopping_list_items AS item USING shopping_twins AS twin WHERE twin.id = item.id AND twin.id <> twin.kept_id;

ALTER TABLE public.shopping_list_items
  DROP CONSTRAINT shopping_list_items_product_id_fkey,
  DROP COLUMN user_id, DROP COLUMN family_id, DROP COLUMN name, DROP COLUMN aisle_id,
  ALTER COLUMN product_id SET NOT NULL,
  ADD CONSTRAINT shopping_list_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.shopping_products(id) ON DELETE CASCADE,
  ADD CONSTRAINT shopping_list_items_product_unit_key UNIQUE NULLS NOT DISTINCT (product_id, unit_id);

DELETE FROM public.essential_products AS twin USING public.essential_products AS kept
WHERE twin.product_id = kept.product_id AND (twin.created_at, twin.id) > (kept.created_at, kept.id);
ALTER TABLE public.essential_products
  DROP COLUMN user_id, DROP COLUMN family_id,
  ADD CONSTRAINT essential_products_product_id_key UNIQUE (product_id);

-- 7. Un seul ordre des rayons ; les rayons jamais rangés passent juste avant « Autres ».
UPDATE public.aisles SET position = ranked.rank FROM (
  SELECT aisles.id, row_number() OVER (
    ORDER BY aisles.name = 'Autres', min(orders.position) NULLS LAST, aisles.position
  ) - 1 AS rank
  FROM public.aisles LEFT JOIN public.user_aisle_orders AS orders ON orders.aisle_id = aisles.id
  GROUP BY aisles.id
) AS ranked WHERE ranked.id = aisles.id;

-- 8. Semaine : un plat par date, et un midi par semaine.
CREATE TABLE public.planned_dishes (
  date date PRIMARY KEY,
  recipe_id uuid REFERENCES public.recipes(id) ON DELETE CASCADE,
  choice text CHECK (choice IN ('parents', 'amis', 'boulot', 'sortir')),
  custom_text text CHECK (btrim(custom_text) <> ''),
  shopped_at timestamptz,
  CONSTRAINT planned_dishes_one_dish CHECK (num_nonnulls(recipe_id, choice, custom_text) = 1)
);

CREATE TABLE public.weekly_lunches (
  week_start date PRIMARY KEY CHECK (extract(isodow FROM week_start) = 1),
  recipe_id uuid REFERENCES public.recipes(id) ON DELETE CASCADE,
  custom_text text CHECK (btrim(custom_text) <> ''),
  shopped_at timestamptz,
  CONSTRAINT weekly_lunches_one_dish CHECK (num_nonnulls(recipe_id, custom_text) = 1)
);

INSERT INTO public.planned_dishes (date, recipe_id, choice, custom_text)
SELECT date,
       CASE WHEN dishes = 1 THEN recipe_id END,
       CASE WHEN dishes = 1 AND lower(label) IN ('parent', 'parents') THEN 'parents' END,
       CASE WHEN dishes > 1 OR (recipe_id IS NULL AND lower(label) NOT IN ('parent', 'parents')) THEN label END
FROM (
  SELECT meal.date, count(*) AS dishes, (array_agg(meal.recipe_id))[1] AS recipe_id,
         string_agg(CASE WHEN meal.rank = 1 THEN meal.label ELSE lower(left(meal.label, 1)) || substr(meal.label, 2) END, ' et ' ORDER BY meal.rank) AS label
  FROM (
    SELECT plans.date, plans.recipe_id, btrim(coalesce(recipes.title, plans.custom_text)) AS label,
           row_number() OVER (PARTITION BY plans.date ORDER BY plans.meal_type DESC, plans.created_at DESC) AS rank
    FROM public.meal_plans AS plans LEFT JOIN public.recipes ON recipes.id = plans.recipe_id
    WHERE plans.family_id IS NOT NULL OR plans.user_id IN (SELECT id FROM household)
  ) AS meal
  GROUP BY meal.date
) AS day;

UPDATE public.planned_dishes SET custom_text = 'Riz au safran et moutabal'
WHERE date = '2026-06-17' AND custom_text IS NOT NULL;

-- 9. Profils : seuls les membres du foyer en gardent un.
DELETE FROM public.profiles WHERE id NOT IN (SELECT id FROM household);
ALTER TABLE public.profiles
  DROP COLUMN show_morning_meals, DROP COLUMN show_noon_meals, DROP COLUMN show_evening_meals;

ALTER TABLE public.tags DROP COLUMN created_by, DROP COLUMN family_id;

DROP TABLE
  public.family_invitations, public.family_members, public.cookiers, public.recipe_shares, public.list_shares,
  public.recipe_favorites, public.recipe_list_items, public.recipe_lists, public.notifications,
  public.product_global_requests, public.user_roles, public.user_aisle_orders, public.meal_plans,
  public.typical_week_meals, public.families;

DROP FUNCTION public.get_user_family_id(uuid);
DROP FUNCTION public.is_family_member(uuid, uuid);
DROP FUNCTION public.is_admin(uuid);
DROP FUNCTION public.has_role(uuid, public.app_role);
DROP TYPE public.app_role;

-- 10. Droits : un membre du foyer accède à tout ce qui est commun.
CREATE FUNCTION public.is_member()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid())
$$;

DO $$
DECLARE
  target text;
BEGIN
  FOREACH target IN ARRAY ARRAY[
    'recipes', 'ingredients', 'steps', 'recipe_tags', 'tags', 'origins', 'units', 'aisles', 'shopping_products',
    'product_seasons', 'essential_products', 'shopping_list_items', 'planned_dishes', 'weekly_lunches'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', target);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', target);
    EXECUTE format('CREATE POLICY "Household members" ON public.%I FOR ALL TO authenticated USING ((SELECT public.is_member())) WITH CHECK ((SELECT public.is_member()))', target);
  END LOOP;

  -- Applications connectées : jamais de suppression de recette ni de produit.
  FOREACH target IN ARRAY ARRAY['recipes', 'shopping_products']
  LOOP
    EXECUTE format('CREATE POLICY "Connected apps cannot delete" ON public.%I AS RESTRICTIVE FOR DELETE USING (NOT (SELECT public.is_connected_app()))', target);
  END LOOP;

  -- Applications connectées : lecture seule.
  FOREACH target IN ARRAY ARRAY['profiles', 'tags', 'origins', 'units', 'aisles', 'product_seasons', 'essential_products']
  LOOP
    EXECUTE format('CREATE POLICY "Connected apps cannot insert" ON public.%I AS RESTRICTIVE FOR INSERT WITH CHECK (NOT (SELECT public.is_connected_app()))', target);
    EXECUTE format('CREATE POLICY "Connected apps cannot update" ON public.%I AS RESTRICTIVE FOR UPDATE USING (NOT (SELECT public.is_connected_app()))', target);
    EXECUTE format('CREATE POLICY "Connected apps cannot delete" ON public.%I AS RESTRICTIVE FOR DELETE USING (NOT (SELECT public.is_connected_app()))', target);
  END LOOP;

  -- Journal alimentaire (données de santé) : aucun accès pour les applications connectées.
  FOREACH target IN ARRAY ARRAY['journal_meals', 'journal_meal_items']
  LOOP
    EXECUTE format('CREATE POLICY "Connected apps have no access" ON public.%I AS RESTRICTIVE FOR ALL USING (NOT (SELECT public.is_connected_app()))', target);
  END LOOP;
END;
$$;

CREATE POLICY "Household members see each other" ON public.profiles
FOR SELECT TO authenticated USING ((SELECT public.is_member()));
CREATE POLICY "Members update their own profile" ON public.profiles
FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "Members own their journal" ON public.journal_meals
FOR ALL TO authenticated
USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_member()))
WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_member()));
CREATE POLICY "Members own their journal items" ON public.journal_meal_items
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.journal_meals WHERE journal_meals.id = meal_id AND user_id = (SELECT auth.uid())))
WITH CHECK (EXISTS (SELECT 1 FROM public.journal_meals WHERE journal_meals.id = meal_id AND user_id = (SELECT auth.uid())));

CREATE POLICY "Household members access recipe images" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'recipe-images' AND (SELECT public.is_member()))
WITH CHECK (bucket_id = 'recipe-images' AND (SELECT public.is_member()));
CREATE POLICY "Connected apps cannot delete recipe images" ON storage.objects
AS RESTRICTIVE FOR DELETE USING (NOT (SELECT public.is_connected_app()));

-- 11. Enregistre une recette et son contenu en une seule transaction, avec les droits de l'appelant.
-- p_recipe_id NULL crée la recette ; une partie NULL (ingrédients, étapes, tags) reste inchangée.
CREATE FUNCTION public.save_recipe(
  p_recipe_id uuid,
  p_fields jsonb,
  p_ingredients jsonb DEFAULT NULL,
  p_steps jsonb DEFAULT NULL,
  p_tag_ids uuid[] DEFAULT NULL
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

  IF p_recipe_id IS NULL THEN
    INSERT INTO public.recipes (
      created_by, title, description, image_url, recipe_type, difficulty, price_level,
      prep_time, cook_time, servings, origin_id, source_url, diet
    )
    VALUES (
      auth.uid(), saved.title, saved.description, saved.image_url, saved.recipe_type, saved.difficulty, saved.price_level,
      saved.prep_time, saved.cook_time, saved.servings, saved.origin_id, saved.source_url, saved.diet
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
      diet = saved.diet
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
    INSERT INTO public.steps (recipe_id, content, position)
    SELECT saved_id, content, (rank - 1)::integer
    FROM jsonb_array_elements_text(p_steps) WITH ORDINALITY AS entries(content, rank);
  END IF;

  IF p_tag_ids IS NOT NULL THEN
    DELETE FROM public.recipe_tags WHERE recipe_id = saved_id;
    INSERT INTO public.recipe_tags (recipe_id, tag_id)
    SELECT DISTINCT saved_id, tag_id FROM unnest(p_tag_ids) AS chosen(tag_id);
  END IF;

  RETURN saved_id;
END;
$$;

-- 12. Courses : un produit déjà dans la liste voit sa quantité augmenter ; déjà coché, il repart de zéro.
-- p_items : [{"product_id", "quantity", "unit_id"}]
CREATE FUNCTION public.add_shopping_items(p_items jsonb)
RETURNS integer
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH added AS (
    INSERT INTO public.shopping_list_items AS item (product_id, unit_id, quantity)
    SELECT product_id, unit_id, round(quantity, CASE WHEN quantity < 20 THEN 2 ELSE 0 END)
    FROM (
      SELECT (entry ->> 'product_id')::uuid AS product_id, (entry ->> 'unit_id')::uuid AS unit_id, sum((entry ->> 'quantity')::numeric) AS quantity
      FROM jsonb_array_elements(p_items) AS entry
      GROUP BY 1, 2
    ) AS wanted
    ON CONFLICT ON CONSTRAINT shopping_list_items_product_unit_key DO UPDATE SET
      quantity = CASE WHEN item.checked THEN excluded.quantity
                      ELSE coalesce(item.quantity + excluded.quantity, item.quantity, excluded.quantity) END,
      checked = false
    RETURNING 1
  )
  SELECT count(*)::integer FROM added
$$;

-- Ajoute aux courses les recettes prévues, une seule fois chacune.
-- p_days : [{"date", "servings"}] ; p_lunch : {"week_start", "servings"} ou NULL
CREATE FUNCTION public.shop_week(p_days jsonb, p_lunch jsonb DEFAULT NULL)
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
  JOIN public.ingredients ON ingredients.recipe_id = recipes.id;

  RETURN public.add_shopping_items(coalesce(items, '[]'));
END;
$$;

CREATE FUNCTION public.save_aisle_order(p_aisle_ids uuid[])
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  UPDATE public.aisles SET position = chosen.rank - 1
  FROM unnest(p_aisle_ids) WITH ORDINALITY AS chosen(id, rank) WHERE aisles.id = chosen.id
$$;

-- 13. Fusion de deux produits, en deux temps : un aperçu enregistré, puis la fusion confirmée.
-- C'est la seule façon pour une application connectée de faire disparaître un produit.
CREATE FUNCTION public.product_merge_side(p_product public.shopping_products)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'id', p_product.id,
    'name', p_product.name,
    'aisle', (SELECT name FROM public.aisles WHERE id = p_product.aisle_id),
    'default_unit', (SELECT name FROM public.units WHERE id = p_product.unit_id)
  )
$$;

CREATE FUNCTION public.product_merge_impact(p_source_id uuid, p_target_id uuid)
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
    'recipes', (SELECT count(DISTINCT recipe_id) FROM public.ingredients WHERE product_id = source.id),
    'shopping_items', (SELECT count(*) FROM public.shopping_list_items WHERE product_id = source.id),
    'essentials', (SELECT count(*) FROM public.essential_products WHERE product_id = source.id),
    'source_months', source_months,
    'target_months', target_months,
    'months_copied', target_months = '[]' AND source_months <> '[]'
  );
END;
$$;

CREATE FUNCTION public.preview_product_merge(p_source_id uuid, p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  described jsonb := public.product_merge_impact(p_source_id, p_target_id);
  saved_id uuid;
BEGIN
  INSERT INTO public.product_merges (requested_by, source_id, target_id, impact)
  VALUES (auth.uid(), p_source_id, p_target_id, described)
  RETURNING id INTO saved_id;
  RETURN described || jsonb_build_object('merge_id', saved_id);
END;
$$;

CREATE FUNCTION public.merge_products(p_merge_id uuid, p_deleted_name text)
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
    'shopping_items', (SELECT coalesce(jsonb_agg(to_jsonb(s)), '[]') FROM public.shopping_list_items s WHERE s.product_id = merge.source_id),
    'essentials', (SELECT coalesce(jsonb_agg(to_jsonb(e)), '[]') FROM public.essential_products e WHERE e.product_id = merge.source_id),
    'seasons', (SELECT coalesce(jsonb_agg(to_jsonb(m)), '[]') FROM public.product_seasons m WHERE m.product_id = merge.source_id),
    'journal_items', (SELECT coalesce(jsonb_agg(to_jsonb(j)), '[]') FROM public.journal_meal_items j WHERE j.product_id = merge.source_id)
  ) WHERE id = merge.id;

  UPDATE public.ingredients SET product_id = merge.target_id WHERE product_id = merge.source_id;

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

REVOKE ALL ON FUNCTION public.product_merge_impact(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.product_merge_side(public.shopping_products) FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  target text;
BEGIN
  FOREACH target IN ARRAY ARRAY[
    'is_member()', 'save_recipe(uuid, jsonb, jsonb, jsonb, uuid[])', 'add_shopping_items(jsonb)', 'shop_week(jsonb, jsonb)',
    'save_aisle_order(uuid[])', 'preview_product_merge(uuid, uuid)', 'merge_products(uuid, text)'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon', target);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', target);
  END LOOP;
END;
$$;
