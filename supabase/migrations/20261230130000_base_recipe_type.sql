-- Une valeur d'énumération ne sert qu'une fois validée : elle a donc sa propre migration.
ALTER TYPE public.recipe_type ADD VALUE IF NOT EXISTS 'base';
