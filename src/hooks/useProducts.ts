import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Product } from '@/domain/Rows';

const PRODUCT_SELECT = '*, aisles (*), units (*), product_seasons (month), essential_products (id)';

export interface ProductDraft {
  name: string;
  aisle_id: string;
  unit_id: string | null;
  is_always_home: boolean;
}

export interface MergeSide {
  name: string;
  aisle: string | null;
  default_unit: string | null;
}

export interface MergePreview {
  merge_id: string;
  source: MergeSide;
  target: MergeSide;
  recipes: number;
  months_copied: boolean;
}

export const useProducts = () =>
  useQuery({
    queryKey: ['products'],
    staleTime: 60 * 1000,
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase.from('shopping_products').select(PRODUCT_SELECT).order('name').limit(5000);
      if (error) throw error;
      return data as unknown as Product[];
    },
  });

const useProductRefresh = () => {
  const queryClient = useQueryClient();
  return () => {
    for (const key of ['products', 'recipes', 'recipe', 'shopping', 'journal-meals', 'journal-product-stats']) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (draft: ProductDraft): Promise<Product> => {
      const { data, error } = await supabase.from('shopping_products').insert(draft).select(PRODUCT_SELECT).single();
      if (error) throw error;
      return data as unknown as Product;
    },
    onSuccess: (product) => {
      queryClient.setQueryData<Product[]>(['products'], (known) => (known ? [...known, product] : known));
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useSaveProduct = () => {
  const refresh = useProductRefresh();
  return useMutation({
    mutationFn: async ({ id, draft, months }: { id: string; draft: ProductDraft; months: number[] }): Promise<void> => {
      const { error } = await supabase.from('shopping_products').update(draft).eq('id', id);
      if (error) throw error;
      const kept = months.length > 0 ? `(${months.join(',')})` : '(0)';
      const removal = await supabase.from('product_seasons').delete().eq('product_id', id).not('month', 'in', kept);
      if (removal.error) throw removal.error;
      if (months.length === 0) return;
      const addition = await supabase
        .from('product_seasons')
        .upsert(months.map((month) => ({ product_id: id, month })), { onConflict: 'product_id,month', ignoreDuplicates: true });
      if (addition.error) throw addition.error;
    },
    onSettled: refresh,
  });
};

export const useDeleteProduct = () => {
  const refresh = useProductRefresh();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from('shopping_products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
};

export const useToggleEssential = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ product, essential }: { product: Product; essential: boolean }): Promise<void> => {
      const { error } = essential
        ? await supabase.from('essential_products').upsert({ product_id: product.id }, { onConflict: 'product_id' })
        : await supabase.from('essential_products').delete().eq('product_id', product.id);
      if (error) throw error;
    },
    onMutate: ({ product, essential }) => {
      queryClient.setQueryData<Product[]>(['products'], (known) =>
        known?.map((row) => (row.id === product.id ? { ...row, essential_products: essential ? { id: 'pending' } : null } : row)),
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });
};

export const usePreviewMerge = () =>
  useMutation({
    mutationFn: async ({ sourceId, targetId }: { sourceId: string; targetId: string }): Promise<MergePreview> => {
      const { data, error } = await supabase.rpc('preview_product_merge', { p_source_id: sourceId, p_target_id: targetId });
      if (error) throw error;
      return data as unknown as MergePreview;
    },
  });

export const useMergeProducts = () => {
  const refresh = useProductRefresh();
  return useMutation({
    mutationFn: async (preview: MergePreview): Promise<void> => {
      const { error } = await supabase.rpc('merge_products', { p_merge_id: preview.merge_id, p_deleted_name: preview.source.name });
      if (error) throw error;
    },
    onSuccess: refresh,
  });
};
