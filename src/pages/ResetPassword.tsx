import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FormField } from '@/components/common/Controls';
import AuthFrame from '@/components/layout/AuthFrame';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const ResetPassword = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [problem, setProblem] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (loading) return null;
  if (!user) {
    return (
      <AuthFrame title="Lien expiré ou invalide" detail="Demande un nouveau lien depuis la page de connexion.">
        <Button asChild size="lg" className="w-full">
          <Link to="/auth">Aller à la connexion</Link>
        </Button>
      </AuthFrame>
    );
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) return setProblem('Le mot de passe doit avoir au moins 8 caractères.');
    if (password !== repeated) return setProblem('Les deux mots de passe sont différents.');
    setIsSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setIsSaving(false);
    if (error) return setProblem("Le mot de passe n'a pas été changé. Choisis-en un autre ou demande un nouveau lien.");
    toast.success('Mot de passe changé');
    navigate('/recipes', { replace: true });
  };

  return (
    <AuthFrame title="Nouveau mot de passe" detail={`Pour ${user.email}`}>
      <form onSubmit={save} className="flex flex-col gap-3">
        <input type="email" autoComplete="username" value={user.email ?? ''} readOnly hidden />
        <FormField label="Nouveau mot de passe">
          <PasswordInput aria-label="Nouveau mot de passe" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </FormField>
        <FormField label="Répéter le mot de passe">
          <PasswordInput aria-label="Répéter le mot de passe" autoComplete="new-password" value={repeated} onChange={(event) => setRepeated(event.target.value)} required />
        </FormField>
        {problem && <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>}
        <Button type="submit" size="lg" className="mt-1" disabled={isSaving}>Enregistrer</Button>
      </form>
    </AuthFrame>
  );
};

export default ResetPassword;
