import { toast } from 'sonner';

const MESSAGES: Record<string, string> = {
  '23505': 'Ce nom ou cet élément existe déjà.',
  '23503': 'Impossible : cet élément est encore utilisé.',
  '42501': "Ton compte n'a pas accès à cette action.",
};

export const showFailure = (action: string, duplicate: string = MESSAGES['23505']) => (error: unknown) => {
  const { code, message } = error as { code?: string; message?: string };
  const offline = /failed to fetch|load failed|networkerror/i.test(message ?? '');
  const known = code === '23505' ? duplicate : MESSAGES[code ?? ''];
  const reason = offline ? 'Pas de connexion.' : known ?? (code === 'P0001' ? message : 'Réessaie dans un instant.');
  toast.error(action, { description: reason });
};
