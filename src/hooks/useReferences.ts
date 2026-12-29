import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Aisle, Origin, Tag, Unit } from '@/domain/Rows';

const HALF_HOUR = 30 * 60 * 1000;

export const useAisles = () =>
  useQuery({
    queryKey: ['aisles'],
    staleTime: HALF_HOUR,
    queryFn: async (): Promise<Aisle[]> => {
      const { data, error } = await supabase.from('aisles').select('*').order('position').order('name');
      if (error) throw error;
      return data;
    },
  });

export const useUnits = () =>
  useQuery({
    queryKey: ['units'],
    staleTime: HALF_HOUR,
    queryFn: async (): Promise<Unit[]> => {
      const { data, error } = await supabase.from('units').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });

export const useOrigins = () =>
  useQuery({
    queryKey: ['origins'],
    staleTime: HALF_HOUR,
    queryFn: async (): Promise<Origin[]> => {
      const { data, error } = await supabase.from('origins').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });

export const useTags = () =>
  useQuery({
    queryKey: ['tags'],
    queryFn: async (): Promise<Tag[]> => {
      const { data, error } = await supabase.from('tags').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });

export const useSaveAisleOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (aisles: Aisle[]): Promise<void> => {
      const { error } = await supabase.rpc('save_aisle_order', { p_aisle_ids: aisles.map((aisle) => aisle.id) });
      if (error) throw error;
    },
    onMutate: (aisles) => queryClient.setQueryData(['aisles'], aisles),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['aisles'] }),
  });
};

export const useSaveAisleFood = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isFood }: { id: string; isFood: boolean }): Promise<void> => {
      const { error } = await supabase.from('aisles').update({ is_food: isFood }).eq('id', id);
      if (error) throw error;
    },
    onMutate: ({ id, isFood }) =>
      queryClient.setQueryData<Aisle[]>(['aisles'], (known) => known?.map((aisle) => (aisle.id === id ? { ...aisle, is_food: isFood } : aisle))),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['aisles'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

const useTagRefresh = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['tags'] });
    queryClient.invalidateQueries({ queryKey: ['recipes'] });
  };
};

export const useCreateTag = () => {
  const refresh = useTagRefresh();
  return useMutation({
    mutationFn: async (name: string): Promise<Tag> => {
      const { data, error } = await supabase.from('tags').insert({ name }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: refresh,
  });
};

export const useRenameTag = () => {
  const refresh = useTagRefresh();
  return useMutation({
    mutationFn: async (tag: Tag): Promise<void> => {
      const { error } = await supabase.from('tags').update({ name: tag.name }).eq('id', tag.id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
};

export const useDeleteTag = () => {
  const refresh = useTagRefresh();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await supabase.from('tags').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
};
