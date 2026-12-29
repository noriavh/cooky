import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { Recipe } from '@/domain/Rows';

const RECIPE_SELECT = `
  *,
  origins (*),
  ingredients (*, units (*), shopping_products (id, name, aisle_id, is_always_home)),
  steps (*),
  recipe_tags (tags (*))
`;

const recipeQuery = () =>
  supabase
    .from('recipes')
    .select(RECIPE_SELECT)
    .order('position', { referencedTable: 'ingredients', ascending: true })
    .order('position', { referencedTable: 'steps', ascending: true });

export interface RecipeFields {
  title: string;
  description: string | null;
  image_url: string | null;
  recipe_type: string;
  difficulty: string;
  price_level: string;
  prep_time: number | null;
  cook_time: number | null;
  servings: number;
  origin_id: string | null;
  source_url: string | null;
  diet: string;
}

export interface RecipeDraft {
  id: string | null;
  fields: RecipeFields;
  ingredients: { product_id: string; quantity: number | null; unit_id: string | null }[];
  steps: string[];
  tagIds: string[];
}

export const useRecipes = () =>
  useQuery({
    queryKey: ['recipes'],
    staleTime: 60 * 1000,
    queryFn: async (): Promise<Recipe[]> => {
      const { data, error } = await recipeQuery().order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as Recipe[];
    },
  });

export const useRecipe = (id: string | undefined) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['recipe', id],
    enabled: !!id,
    placeholderData: () => queryClient.getQueryData<Recipe[]>(['recipes'])?.find((recipe) => recipe.id === id),
    queryFn: async (): Promise<Recipe | null> => {
      const { data, error } = await recipeQuery().eq('id', id ?? '').maybeSingle();
      if (error) throw error;
      return data as unknown as Recipe | null;
    },
  });
};

const useRecipeRefresh = () => {
  const queryClient = useQueryClient();
  return async () => {
    queryClient.invalidateQueries({ queryKey: ['week'] });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['recipes'] }),
      queryClient.invalidateQueries({ queryKey: ['recipe'] }),
    ]);
  };
};

export const useSaveRecipe = () => {
  const refresh = useRecipeRefresh();
  return useMutation({
    mutationFn: async (draft: RecipeDraft): Promise<string> => {
      const { data, error } = await supabase.rpc('save_recipe', {
        p_recipe_id: draft.id as string,
        p_fields: draft.fields as unknown as Json,
        p_ingredients: draft.ingredients,
        p_steps: draft.steps,
        p_tag_ids: draft.tagIds,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: refresh,
  });
};

export const useSaveRecipePhoto = () => {
  const refresh = useRecipeRefresh();
  return useMutation({
    mutationFn: async ({ id, imageUrl }: { id: string; imageUrl: string | null }): Promise<void> => {
      const { error } = await supabase.from('recipes').update({ image_url: imageUrl }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
};

export const useDeleteRecipe = () => {
  const refresh = useRecipeRefresh();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from('recipes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
};

export const useTagRecipes = () => {
  const refresh = useRecipeRefresh();
  return useMutation({
    mutationFn: async ({ recipeIds, tagId }: { recipeIds: string[]; tagId: string }): Promise<void> => {
      const { error } = await supabase
        .from('recipe_tags')
        .upsert(recipeIds.map((recipe_id) => ({ recipe_id, tag_id: tagId })), { onConflict: 'recipe_id,tag_id', ignoreDuplicates: true });
      if (error) throw error;
    },
    onSuccess: refresh,
  });
};
