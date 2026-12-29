import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/AuthContext';

export type Profile = Tables<'profiles'>;

export const useProfile = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['profile', user?.id],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', user?.id ?? '').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
};

export const useSaveProfile = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: Partial<Pick<Profile, 'username' | 'diet'>>): Promise<void> => {
      const { error } = await supabase.from('profiles').update(change).eq('id', user?.id ?? '');
      if (error) throw error;
    },
    onSuccess: (_saved, change) => {
      if (change.diet) sessionStorage.removeItem('cooky.filters');
      return queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
};
