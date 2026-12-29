-- Fusion de deux produits en double, en deux temps : un aperçu enregistré, puis la fusion confirmée.
-- C'est la seule façon pour une application connectée de faire disparaître un produit :
-- la suppression directe reste bloquée par la politique "Connected apps cannot delete products".
CREATE TABLE public.product_merges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_id uuid NOT NULL,
  target_id uuid NOT NULL,
  impact jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  merged_at timestamptz,
  backup jsonb
);

-- Aucune politique : la table n'est accessible qu'aux fonctions ci-dessous.
ALTER TABLE public.product_merges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.product_merges FROM PUBLIC, anon, authenticated;

-- Vérifie les droits de l'appelant et décrit ce que la fusion changera.
CREATE FUNCTION public.product_merge_impact(p_source_id uuid, p_target_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller uuid := auth.uid();
  caller_family uuid := public.get_user_family_id(auth.uid());
  source public.shopping_products;
  target public.shopping_products;
  source_global boolean;
  target_global boolean;
  target_editable boolean;
  source_months jsonb;
  target_months jsonb;
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'connexion requise' USING ERRCODE = '42501';
  END IF;
  IF p_source_id = p_target_id THEN
    RAISE EXCEPTION 'Un produit ne peut pas être fusionné avec lui-même';
  END IF;

  SELECT * INTO source FROM public.shopping_products WHERE id = p_source_id
    AND ((user_id IS NULL AND family_id IS NULL) OR user_id = caller OR family_id = caller_family);
  SELECT * INTO target FROM public.shopping_products WHERE id = p_target_id
    AND ((user_id IS NULL AND family_id IS NULL) OR user_id = caller OR family_id = caller_family);
  IF source.id IS NULL OR target.id IS NULL THEN
    RAISE EXCEPTION 'L''un des deux produits est introuvable';
  END IF;

  source_global := source.user_id IS NULL AND source.family_id IS NULL;
  target_global := target.user_id IS NULL AND target.family_id IS NULL;
  target_editable := NOT target_global OR public.is_admin(caller);

  IF source_global AND NOT public.is_admin(caller) THEN
    RAISE EXCEPTION 'seuls les administrateurs de Cooky peuvent supprimer un produit global' USING ERRCODE = '42501';
  END IF;
  IF source_global AND NOT target_global THEN
    RAISE EXCEPTION 'Un produit global ne peut être remplacé que par un autre produit global, sinon les autres utilisateurs le perdraient';
  END IF;
  IF source.family_id IS NOT NULL AND NOT target_global AND target.family_id IS DISTINCT FROM source.family_id THEN
    RAISE EXCEPTION 'Un produit de la famille ne peut être remplacé que par un produit de la même famille ou un produit global';
  END IF;

  SELECT coalesce(jsonb_agg(month ORDER BY month), '[]') INTO source_months FROM public.product_seasons WHERE product_id = source.id;
  SELECT coalesce(jsonb_agg(month ORDER BY month), '[]') INTO target_months FROM public.product_seasons WHERE product_id = target.id;

  RETURN jsonb_build_object(
    'source', public.product_merge_side(source),
    'target', public.product_merge_side(target),
    'recipes', (SELECT count(DISTINCT recipe_id) FROM public.ingredients WHERE product_id = source.id),
    'recipes_of_others', (
      SELECT count(DISTINCT recipes.id) FROM public.ingredients JOIN public.recipes ON recipes.id = ingredients.recipe_id
      WHERE ingredients.product_id = source.id
        AND recipes.owner_id <> caller AND (recipes.family_id IS NULL OR recipes.family_id IS DISTINCT FROM caller_family)
    ),
    'shopping_items', (SELECT count(*) FROM public.shopping_list_items WHERE product_id = source.id),
    'essentials', (SELECT count(*) FROM public.essential_products WHERE product_id = source.id),
    'source_months', source_months,
    'target_months', target_months,
    'months_copied', target_editable AND target_months = '[]' AND source_months <> '[]',
    'pending_request', EXISTS (SELECT 1 FROM public.product_global_requests WHERE product_id = source.id AND status = 'pending')
  );
END;
$$;

CREATE FUNCTION public.product_merge_side(p_product public.shopping_products)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'id', p_product.id,
    'name', p_product.name,
    'scope', CASE WHEN p_product.family_id IS NOT NULL THEN 'famille' WHEN p_product.user_id IS NOT NULL THEN 'perso' ELSE 'global' END,
    'aisle', (SELECT name FROM public.aisles WHERE id = p_product.aisle_id),
    'default_unit', (SELECT name FROM public.units WHERE id = p_product.unit_id)
  )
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
  target_name text;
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
  target_name := merge.impact #>> '{target,name}';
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
    'journal_items', (SELECT coalesce(jsonb_agg(to_jsonb(j)), '[]') FROM public.journal_meal_items j WHERE j.product_id = merge.source_id),
    'global_requests', (SELECT coalesce(jsonb_agg(to_jsonb(r)), '[]') FROM public.product_global_requests r WHERE r.product_id = merge.source_id)
  ) WHERE id = merge.id;

  UPDATE public.ingredients
  SET product_id = merge.target_id, name = CASE WHEN lower(name) = lower(source_name) THEN target_name ELSE name END
  WHERE product_id = merge.source_id;

  UPDATE public.shopping_list_items
  SET product_id = merge.target_id, name = CASE WHEN lower(name) = lower(source_name) THEN target_name ELSE name END
  WHERE product_id = merge.source_id;

  UPDATE public.essential_products e SET product_id = merge.target_id
  WHERE e.product_id = merge.source_id AND NOT EXISTS (
    SELECT 1 FROM public.essential_products kept
    WHERE kept.product_id = merge.target_id AND kept.user_id = e.user_id AND kept.family_id IS NOT DISTINCT FROM e.family_id
  );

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
REVOKE ALL ON FUNCTION public.preview_product_merge(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.merge_products(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.preview_product_merge(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.merge_products(uuid, text) TO authenticated;
