-- Vérifie les droits et les règles de la base « foyer unique ». Tout est annulé à la fin.
-- Lancement : scripts/local-db.sh test
BEGIN;
CREATE TEMP TABLE people ON COMMIT DROP AS
SELECT (SELECT id FROM public.profiles ORDER BY username LIMIT 1) AS one,
       (SELECT id FROM public.profiles ORDER BY username OFFSET 1 LIMIT 1) AS other,
       (SELECT id FROM auth.users WHERE id NOT IN (SELECT id FROM public.profiles) LIMIT 1) AS stranger,
       (SELECT id FROM public.recipes WHERE title = 'Tartiflette' LIMIT 1) AS recipe;
CREATE TEMP TABLE goods ON COMMIT DROP AS SELECT product.id, row_number() OVER (ORDER BY product.name) AS n
FROM public.shopping_products AS product JOIN public.aisles ON aisles.id = product.aisle_id WHERE aisles.is_food;
GRANT SELECT ON people, goods TO authenticated, anon;

CREATE FUNCTION pg_temp.act_as(p_user uuid, p_app text DEFAULT NULL) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', jsonb_strip_nulls(jsonb_build_object('sub', p_user, 'role', 'authenticated', 'client_id', p_app))::text, true);
  PERFORM set_config('role', 'authenticated', true);
END; $$;
CREATE FUNCTION pg_temp.expect(p_label text, p_ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF p_ok IS NOT TRUE THEN RAISE EXCEPTION 'ÉCHEC : %', p_label; END IF;
  RAISE NOTICE 'ok : %', p_label;
END; $$;
CREATE FUNCTION pg_temp.refused(p_label text, p_sql text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE touched integer;
BEGIN
  BEGIN
    EXECUTE p_sql;
    GET DIAGNOSTICS touched = ROW_COUNT;
  EXCEPTION WHEN insufficient_privilege OR check_violation OR not_null_violation OR unique_violation OR foreign_key_violation OR raise_exception THEN
    RAISE NOTICE 'ok : %', p_label;
    RETURN;
  END;
  IF touched > 0 THEN RAISE EXCEPTION 'ÉCHEC : % (% ligne(s) touchée(s))', p_label, touched; END IF;
  RAISE NOTICE 'ok : %', p_label;
END; $$;

-- Un compte sans profil n'a accès à rien
SELECT pg_temp.act_as((SELECT stranger FROM people));
SELECT pg_temp.expect('sans profil : aucune recette', (SELECT count(*) = 0 FROM public.recipes));
SELECT pg_temp.expect('sans profil : aucun produit', (SELECT count(*) = 0 FROM public.shopping_products));
SELECT pg_temp.expect('sans profil : aucun profil visible', (SELECT count(*) = 0 FROM public.profiles));
SELECT pg_temp.refused('sans profil : ne peut pas ajouter de tag', $$INSERT INTO public.tags (name) VALUES ('Intrus')$$);
SELECT pg_temp.refused('sans profil : ne peut pas s''ajouter au foyer', $$INSERT INTO public.profiles (id, username) SELECT stranger, 'intrus' FROM people$$);
RESET role;
SET LOCAL role anon;
SELECT pg_temp.refused('sans connexion : recettes refusées', 'SELECT 1 FROM public.recipes');
SELECT pg_temp.refused('sans connexion : pas de fonction', $$SELECT public.add_shopping_items('[]')$$);
RESET role;

-- Un membre modifie ce que l'autre a créé
SELECT pg_temp.act_as((SELECT other FROM people));
UPDATE public.recipes SET description = 'essai' WHERE id = (SELECT recipe FROM people);
SELECT pg_temp.expect('l''autre membre modifie la recette', (SELECT description = 'essai' FROM public.recipes WHERE id = (SELECT recipe FROM people)));
SELECT pg_temp.refused('pas le profil de l''autre', $$UPDATE public.profiles SET username = 'x' WHERE id = (SELECT one FROM people)$$);

-- Journal privé
INSERT INTO public.journal_meals (user_id, date, slot_type) SELECT other, '2030-01-01', 'noon' FROM people;
INSERT INTO public.journal_meal_items (meal_id, product_id) SELECT (SELECT id FROM public.journal_meals WHERE date = '2030-01-01'), id FROM goods WHERE n = 1;
SELECT pg_temp.expect('je vois mon journal', (SELECT count(*) = 1 FROM public.journal_meal_items WHERE meal_id = (SELECT id FROM public.journal_meals WHERE date = '2030-01-01')));
RESET role;
SELECT pg_temp.act_as((SELECT one FROM people));
SELECT pg_temp.expect('pas le journal de l''autre', NOT EXISTS (SELECT 1 FROM public.journal_meals WHERE user_id <> (SELECT one FROM people))
  AND NOT EXISTS (SELECT 1 FROM public.journal_meal_items WHERE meal_id NOT IN (SELECT id FROM public.journal_meals)));
SELECT pg_temp.refused('pas d''écriture au nom de l''autre', $$INSERT INTO public.journal_meals (user_id, date, slot_type) SELECT other, '2030-01-02', 'noon' FROM people$$);

-- Règles
SELECT pg_temp.refused('ingrédient sans produit', $$INSERT INTO public.ingredients (recipe_id, position) SELECT recipe, 99 FROM people$$);
SELECT pg_temp.refused('article sans produit', $$INSERT INTO public.shopping_list_items (quantity) VALUES (1)$$);
SELECT pg_temp.refused('produit du même nom', $$INSERT INTO public.shopping_products (name, aisle_id) SELECT upper(name), aisle_id FROM public.shopping_products LIMIT 1$$);
SELECT pg_temp.refused('produit sans rayon', $$INSERT INTO public.shopping_products (name) VALUES ('Sans rayon')$$);
SELECT pg_temp.refused('produit utilisé dans une recette', $$DELETE FROM public.shopping_products WHERE id = (SELECT product_id FROM public.ingredients LIMIT 1)$$);
SELECT pg_temp.refused('produit non alimentaire dans une recette', $$INSERT INTO public.ingredients (recipe_id, product_id, position) SELECT recipe, (SELECT product.id FROM public.shopping_products AS product JOIN public.aisles ON aisles.id = aisle_id WHERE NOT is_food LIMIT 1), 99 FROM people$$);
SELECT pg_temp.refused('produit d''une recette vers un rayon non alimentaire', $$UPDATE public.shopping_products SET aisle_id = (SELECT id FROM public.aisles WHERE NOT is_food LIMIT 1) WHERE id = (SELECT product_id FROM public.ingredients LIMIT 1)$$);
SELECT pg_temp.refused('rayon utilisé en recette rendu non alimentaire', $$UPDATE public.aisles SET is_food = false WHERE name = 'Fruits et légumes'$$);
INSERT INTO public.planned_dishes (date, choice) VALUES ('2030-01-01', 'amis');
SELECT pg_temp.refused('deux plats à la même date', $$INSERT INTO public.planned_dishes (date, choice) VALUES ('2030-01-01', 'boulot')$$);
SELECT pg_temp.refused('recette et choix rapide ensemble', $$INSERT INTO public.planned_dishes (date, choice, recipe_id) SELECT '2030-01-02', 'amis', recipe FROM people$$);
SELECT pg_temp.refused('midi hors du lundi', $$INSERT INTO public.weekly_lunches (week_start, custom_text) VALUES ('2030-01-01', 'Soupe')$$);

-- Courses
DELETE FROM public.shopping_list_items;
SELECT public.add_shopping_items((SELECT jsonb_agg(jsonb_build_object('product_id', id, 'quantity', 2)) FROM goods WHERE n = 1));
SELECT public.add_shopping_items((SELECT jsonb_agg(jsonb_build_object('product_id', id, 'quantity', 3)) FROM goods WHERE n = 1));
SELECT pg_temp.expect('un produit déjà présent augmente', (SELECT count(*) = 1 AND sum(quantity) = 5 FROM public.shopping_list_items));
UPDATE public.shopping_list_items SET checked = true;
SELECT public.add_shopping_items((SELECT jsonb_agg(jsonb_build_object('product_id', id, 'quantity', 1)) FROM goods WHERE n = 1));
SELECT pg_temp.expect('un produit coché repart de zéro', (SELECT quantity = 1 AND NOT checked FROM public.shopping_list_items));

-- Semaine vers courses, une seule fois
UPDATE public.shopping_products SET is_always_home = false WHERE is_always_home;
DELETE FROM public.shopping_list_items;
INSERT INTO public.planned_dishes (date, recipe_id) SELECT '2030-01-03', recipe FROM people;
INSERT INTO public.weekly_lunches (week_start, recipe_id) SELECT '2029-12-31', recipe FROM people;
SELECT public.shop_week('[{"date": "2030-01-03", "servings": 4}, {"date": "2030-01-01", "servings": 4}]', '{"week_start": "2029-12-31", "servings": 10}');
SELECT pg_temp.expect('quantités pour 4 + 10 personnes', (
  SELECT bool_and(abs(item.quantity - wanted.quantity) <= 0.5) AND count(*) > 3 FROM public.shopping_list_items AS item JOIN (
    SELECT product_id, unit_id, sum(ingredients.quantity) * 14 / max(recipes.servings) AS quantity
    FROM public.ingredients JOIN public.recipes ON recipes.id = recipe_id WHERE recipe_id = (SELECT recipe FROM people) GROUP BY 1, 2
  ) AS wanted ON wanted.product_id = item.product_id AND wanted.unit_id IS NOT DISTINCT FROM item.unit_id WHERE wanted.quantity IS NOT NULL));
SELECT pg_temp.expect('une semaine ne s''ajoute qu''une fois', public.shop_week('[{"date": "2030-01-03", "servings": 4}]', '{"week_start": "2029-12-31", "servings": 10}') = 0);

DELETE FROM public.shopping_list_items;
UPDATE public.planned_dishes SET shopped_at = NULL WHERE date = '2030-01-03';
SELECT public.shop_week('[{"date": "2030-01-03", "servings": 4}]', NULL, ARRAY(SELECT product_id FROM public.ingredients WHERE recipe_id = (SELECT recipe FROM people) ORDER BY position LIMIT 2));
SELECT pg_temp.expect('les produits décochés ne sont pas ajoutés', (SELECT count(*) > 0 FROM public.shopping_list_items) AND NOT EXISTS (
  SELECT 1 FROM public.shopping_list_items WHERE product_id IN (SELECT product_id FROM public.ingredients WHERE recipe_id = (SELECT recipe FROM people) ORDER BY position LIMIT 2)));

DELETE FROM public.shopping_list_items;
UPDATE public.planned_dishes SET shopped_at = NULL WHERE date = '2030-01-03';
UPDATE public.shopping_products SET is_always_home = true WHERE id = (SELECT product_id FROM public.ingredients WHERE recipe_id = (SELECT recipe FROM people) ORDER BY position LIMIT 1);
SELECT public.shop_week('[{"date": "2030-01-03", "servings": 4}]');
SELECT pg_temp.expect('sans choix, ce qui est toujours à la maison n''est pas ajouté', (SELECT count(*) > 0 FROM public.shopping_list_items) AND NOT EXISTS (
  SELECT 1 FROM public.shopping_list_items AS item JOIN public.shopping_products AS product ON product.id = item.product_id WHERE product.is_always_home));
DELETE FROM public.shopping_list_items;
UPDATE public.planned_dishes SET shopped_at = NULL WHERE date = '2030-01-03';
SELECT public.shop_week('[{"date": "2030-01-03", "servings": 4}]', NULL, '{}');
SELECT pg_temp.expect('un produit toujours à la maison peut être recoché', EXISTS (
  SELECT 1 FROM public.shopping_list_items AS item JOIN public.shopping_products AS product ON product.id = item.product_id WHERE product.is_always_home));

-- Recette en une transaction
DO $$
DECLARE before_count integer; after_count integer;
BEGIN
  SELECT count(*) INTO before_count FROM public.ingredients WHERE recipe_id = (SELECT recipe FROM people);
  BEGIN
    PERFORM public.save_recipe((SELECT recipe FROM people), '{"title": "Cassée"}', '[{"quantity": 1}]', '["étape"]');
    RAISE EXCEPTION 'ÉCHEC : ingrédient sans produit accepté';
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
  SELECT count(*) INTO after_count FROM public.ingredients WHERE recipe_id = (SELECT recipe FROM people);
  PERFORM pg_temp.expect('une erreur ne perd aucun ingrédient', before_count = after_count AND before_count > 0
    AND (SELECT title = 'Tartiflette' FROM public.recipes WHERE id = (SELECT recipe FROM people)));
END; $$;
SELECT pg_temp.expect('recette créée avec photo', (SELECT image_url = 'http://photo' AND created_by = (SELECT one FROM people) FROM public.recipes
  WHERE id = public.save_recipe(NULL, '{"title": "Neuve", "image_url": "http://photo"}', (SELECT jsonb_agg(jsonb_build_object('product_id', id, 'quantity', 1)) FROM goods WHERE n <= 2), '["a"]') ) IS NOT FALSE);

-- Fusion
INSERT INTO public.shopping_list_items (product_id, quantity) SELECT id, 4 FROM goods WHERE n = 2 ON CONFLICT DO NOTHING;
DO $$
DECLARE preview jsonb; source uuid := (SELECT id FROM goods WHERE n = 2); target uuid := (SELECT id FROM goods WHERE n = 3);
BEGIN
  preview := public.preview_product_merge(source, target);
  PERFORM public.merge_products((preview ->> 'merge_id')::uuid, preview #>> '{source,name}');
  PERFORM pg_temp.expect('la fusion déplace tout', NOT EXISTS (SELECT 1 FROM public.shopping_products WHERE id = source)
    AND EXISTS (SELECT 1 FROM public.ingredients WHERE product_id = target) AND EXISTS (SELECT 1 FROM public.shopping_list_items WHERE product_id = target AND quantity = 4));
END; $$;
RESET role;

-- Application connectée
SELECT pg_temp.act_as((SELECT other FROM people), 'claude');
SELECT pg_temp.expect('connecteur : lit les recettes', (SELECT count(*) > 0 FROM public.recipes));
SELECT pg_temp.expect('connecteur : pas de journal', (SELECT count(*) = 0 FROM public.journal_meals) AND (SELECT count(*) = 0 FROM public.journal_meal_items));
SELECT pg_temp.refused('connecteur : pas de suppression de recette', 'DELETE FROM public.recipes');
SELECT pg_temp.refused('connecteur : pas de suppression de produit', 'DELETE FROM public.shopping_products');
SELECT pg_temp.refused('connecteur : pas de changement de profil', $$UPDATE public.profiles SET username = 'x'$$);
SELECT pg_temp.refused('connecteur : pas de changement de rayon', 'UPDATE public.aisles SET position = 0');
INSERT INTO public.planned_dishes (date, choice) VALUES ('2030-02-01', 'sortir');
SELECT pg_temp.expect('connecteur : remplit la semaine', EXISTS (SELECT 1 FROM public.planned_dishes WHERE date = '2030-02-01'));
RESET role;

-- Supprimer un compte ne supprime aucune recette
CREATE TEMP TABLE before ON COMMIT DROP AS SELECT count(*) AS recipes FROM public.recipes;
DELETE FROM auth.users WHERE id = (SELECT other FROM people);
SELECT pg_temp.expect('supprimer un compte garde les recettes', (SELECT count(*) FROM public.recipes) = (SELECT recipes FROM before));
ROLLBACK;
