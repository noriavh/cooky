import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ShoppingItem } from '@/domain/Rows';

export interface ShoppingAddition {
  product_id: string;
  quantity: number | null;
  unit_id: string | null;
}

export interface ShoppingChange {
  id: string;
  checked?: boolean;
  quantity?: number;
  unit_id?: string | null;
}

const KEY = ['shopping'];

export const useShoppingList = () =>
  useQuery({
    queryKey: KEY,
    refetchInterval: 15 * 1000,
    refetchOnWindowFocus: 'always',
    queryFn: async (): Promise<ShoppingItem[]> => {
      const { data, error } = await supabase
        .from('shopping_list_items')
        .select('*, units (*), shopping_products (id, name, aisle_id)')
        .order('created_at')
        .order('id');
      if (error) throw error;
      return data as unknown as ShoppingItem[];
    },
  });

const useOptimisticList = () => {
  const queryClient = useQueryClient();
  const change = async (next: (items: ShoppingItem[]) => ShoppingItem[]) => {
    await queryClient.cancelQueries({ queryKey: KEY });
    const before = queryClient.getQueryData<ShoppingItem[]>(KEY);
    queryClient.setQueryData<ShoppingItem[]>(KEY, (items) => (items ? next(items) : items));
    return { before };
  };
  const undo = (context: { before?: ShoppingItem[] } | undefined) => queryClient.setQueryData(KEY, context?.before);
  const settle = () => {
    if (queryClient.isMutating({ mutationKey: KEY }) <= 1) queryClient.invalidateQueries({ queryKey: KEY });
  };
  return { change, undo, settle };
};

export const useAddToShopping = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: KEY,
    mutationFn: async (items: ShoppingAddition[]): Promise<number> => {
      const { data, error } = await supabase.rpc('add_shopping_items', { p_items: items as never });
      if (error) throw error;
      return data;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
};

export const useChangeShoppingItem = () => {
  const list = useOptimisticList();
  return useMutation({
    mutationKey: KEY,
    mutationFn: async ({ id, ...change }: ShoppingChange): Promise<void> => {
      const { error } = await supabase.from('shopping_list_items').update(change).eq('id', id);
      if (error) throw error;
    },
    onMutate: ({ id, ...change }) => list.change((items) => items.map((item) => (item.id === id ? { ...item, ...change } : item))),
    onError: (_error, _change, context) => list.undo(context),
    onSettled: list.settle,
  });
};

export const useRemoveShoppingItems = () => {
  const list = useOptimisticList();
  return useMutation({
    mutationKey: KEY,
    mutationFn: async (ids: string[]): Promise<void> => {
      const { error } = await supabase.from('shopping_list_items').delete().in('id', ids);
      if (error) throw error;
    },
    onMutate: (ids) => list.change((items) => items.filter((item) => !ids.includes(item.id))),
    onError: (_error, _ids, context) => list.undo(context),
    onSettled: list.settle,
  });
};
