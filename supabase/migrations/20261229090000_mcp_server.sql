-- Les applications connectées via OAuth (connecteur MCP) reçoivent un jeton portant un "client_id".
-- Ces politiques restrictives s'ajoutent aux politiques existantes sans rien changer pour l'app Cooky.
CREATE OR REPLACE FUNCTION public.is_connected_app()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT (auth.jwt() ->> 'client_id') IS NOT NULL
$$;

CREATE POLICY "Connected apps cannot delete recipes" ON public.recipes
AS RESTRICTIVE FOR DELETE
USING (NOT (SELECT public.is_connected_app()));

CREATE POLICY "Connected apps cannot delete products" ON public.shopping_products
AS RESTRICTIVE FOR DELETE
USING (NOT (SELECT public.is_connected_app()));

CREATE POLICY "Connected apps cannot delete recipe images" ON storage.objects
AS RESTRICTIVE FOR DELETE
USING (NOT (SELECT public.is_connected_app()));

-- Tables hors du périmètre du connecteur : aucune écriture.
DO $$
DECLARE
  target text;
BEGIN
  FOREACH target IN ARRAY ARRAY[
    'user_roles', 'profiles', 'families', 'family_members', 'family_invitations', 'cookiers',
    'notifications', 'product_global_requests', 'product_seasons', 'essential_products',
    'meal_plans', 'typical_week_meals', 'recipe_lists', 'recipe_list_items', 'recipe_shares',
    'list_shares', 'recipe_favorites', 'user_aisle_orders', 'tags', 'units', 'aisles', 'origins'
  ]
  LOOP
    EXECUTE format('CREATE POLICY "Connected apps cannot insert" ON public.%I AS RESTRICTIVE FOR INSERT WITH CHECK (NOT (SELECT public.is_connected_app()))', target);
    EXECUTE format('CREATE POLICY "Connected apps cannot update" ON public.%I AS RESTRICTIVE FOR UPDATE USING (NOT (SELECT public.is_connected_app()))', target);
    EXECUTE format('CREATE POLICY "Connected apps cannot delete" ON public.%I AS RESTRICTIVE FOR DELETE USING (NOT (SELECT public.is_connected_app()))', target);
  END LOOP;
END;
$$;

-- Journal alimentaire (données de santé) : ni lecture, ni écriture.
CREATE POLICY "Connected apps cannot access journal meals" ON public.journal_meals
AS RESTRICTIVE FOR ALL
USING (NOT (SELECT public.is_connected_app()));

CREATE POLICY "Connected apps cannot access journal meal items" ON public.journal_meal_items
AS RESTRICTIVE FOR ALL
USING (NOT (SELECT public.is_connected_app()));

-- Enregistre une recette et son contenu en une seule transaction, avec les droits de l'appelant.
-- p_recipe_id NULL crée la recette ; une partie NULL (ingrédients, étapes, tags) reste inchangée.
CREATE OR REPLACE FUNCTION public.save_recipe(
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
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Connexion requise pour enregistrer une recette' USING ERRCODE = '42501';
  END IF;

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
      owner_id, family_id, title, description, recipe_type, difficulty, price_level,
      prep_time, cook_time, servings, origin_id, source_url, diet
    )
    VALUES (
      auth.uid(), public.get_user_family_id(auth.uid()), saved.title, saved.description, saved.recipe_type,
      saved.difficulty, saved.price_level, saved.prep_time, saved.cook_time, saved.servings,
      saved.origin_id, saved.source_url, saved.diet
    )
    RETURNING id INTO saved_id;
  ELSE
    UPDATE public.recipes SET
      title = saved.title,
      description = saved.description,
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
    INSERT INTO public.ingredients (recipe_id, name, quantity, unit_id, product_id, position)
    SELECT saved_id, item ->> 'name', (item ->> 'quantity')::numeric, (item ->> 'unit_id')::uuid,
           (item ->> 'product_id')::uuid, (rank - 1)::integer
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

REVOKE ALL ON FUNCTION public.save_recipe(uuid, jsonb, jsonb, jsonb, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_recipe(uuid, jsonb, jsonb, jsonb, uuid[]) TO authenticated;
