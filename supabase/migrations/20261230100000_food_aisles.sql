-- Un rayon est alimentaire ou non. Une recette ne prend que des produits d'un rayon alimentaire.
ALTER TABLE public.aisles ADD COLUMN is_food boolean NOT NULL DEFAULT true;

UPDATE public.aisles SET is_food = false WHERE name IN (
  'Hygiène et entretien', 'Bébé et puériculture', 'Animalerie',
  'Papeterie et bureau', 'Jardin et extérieur', 'Maison et cuisine'
);

CREATE FUNCTION public.refuse_non_food_ingredient()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  refused record;
BEGIN
  SELECT product.name, aisle.name AS aisle INTO refused
  FROM public.shopping_products AS product JOIN public.aisles AS aisle ON aisle.id = product.aisle_id
  WHERE product.id = NEW.product_id AND NOT aisle.is_food;
  IF FOUND THEN
    RAISE EXCEPTION '« % » est au rayon « % », qui n''est pas alimentaire : il ne peut pas être dans une recette.', refused.name, refused.aisle;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.refuse_non_food_move()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  used integer;
BEGIN
  IF EXISTS (SELECT 1 FROM public.aisles WHERE id = NEW.aisle_id AND NOT is_food) THEN
    SELECT count(DISTINCT recipe_id) INTO used FROM public.ingredients WHERE product_id = NEW.id;
    IF used > 0 THEN
      RAISE EXCEPTION '« % » sert dans % recette(s) : il doit rester dans un rayon alimentaire.', NEW.name, used;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.refuse_non_food_aisle()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  used integer;
BEGIN
  SELECT count(DISTINCT product.id) INTO used
  FROM public.shopping_products AS product JOIN public.ingredients AS ingredient ON ingredient.product_id = product.id
  WHERE product.aisle_id = NEW.id;
  IF used > 0 THEN
    RAISE EXCEPTION '% produit(s) du rayon « % » servent dans des recettes : il doit rester alimentaire.', used, NEW.name;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER ingredients_food_only BEFORE INSERT OR UPDATE OF product_id ON public.ingredients
FOR EACH ROW EXECUTE FUNCTION public.refuse_non_food_ingredient();

CREATE TRIGGER products_in_recipes_stay_food BEFORE UPDATE OF aisle_id ON public.shopping_products
FOR EACH ROW WHEN (OLD.aisle_id IS DISTINCT FROM NEW.aisle_id) EXECUTE FUNCTION public.refuse_non_food_move();

CREATE TRIGGER aisles_in_recipes_stay_food BEFORE UPDATE OF is_food ON public.aisles
FOR EACH ROW WHEN (OLD.is_food AND NOT NEW.is_food) EXECUTE FUNCTION public.refuse_non_food_aisle();

REVOKE ALL ON FUNCTION public.refuse_non_food_ingredient(), public.refuse_non_food_move(), public.refuse_non_food_aisle()
FROM PUBLIC, anon, authenticated;
