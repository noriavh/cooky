import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { FormField, SelectField } from '@/components/common/Controls';
import PageHeader from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuth } from '@/contexts/AuthContext';
import { Labels } from '@/domain/Labels';
import type { Diet } from '@/domain/Rows';
import { useProfile, useSaveProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { showFailure } from '@/lib/failure';

const PasswordForm = ({ email }: { email: string }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeated, setRepeated] = useState('');
  const [problem, setProblem] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (next.length < 8) return setProblem('Le nouveau mot de passe doit avoir au moins 8 caractères.');
    if (next !== repeated) return setProblem('Les deux nouveaux mots de passe sont différents.');
    setIsSaving(true);
    setProblem('');
    const check = await supabase.auth.signInWithPassword({ email, password: current });
    const result = check.error ? check : await supabase.auth.updateUser({ password: next });
    setIsSaving(false);
    if (check.error) return setProblem('Le mot de passe actuel est incorrect.');
    if (result.error) return setProblem("Le mot de passe n'a pas été changé. Choisis-en un autre.");
    setCurrent('');
    setNext('');
    setRepeated('');
    toast.success('Mot de passe changé');
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-3 rounded-[18px] bg-card p-4 md:p-5">
      <h2 className="text-xl">Mot de passe</h2>
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <FormField label="Mot de passe actuel">
        <PasswordInput aria-label="Mot de passe actuel" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} required />
      </FormField>
      <FormField label="Nouveau mot de passe">
        <PasswordInput aria-label="Nouveau mot de passe" autoComplete="new-password" value={next} onChange={(event) => setNext(event.target.value)} required />
      </FormField>
      <FormField label="Répéter le nouveau">
        <PasswordInput aria-label="Répéter le nouveau mot de passe" autoComplete="new-password" value={repeated} onChange={(event) => setRepeated(event.target.value)} required />
      </FormField>
      {problem && <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>}
      <Button type="submit" className="self-start" disabled={isSaving}>Changer le mot de passe</Button>
    </form>
  );
};

const Profile = () => {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const saveProfile = useSaveProfile();
  const [name, setName] = useState(profile?.username ?? '');

  const save = (change: { username?: string; diet?: Diet }) =>
    saveProfile.mutate(change, { onSuccess: () => toast.success('Profil enregistré'), onError: showFailure("Le profil n'a pas été enregistré") });

  return (
    <>
      <PageHeader title="Mon profil" />
      <div className="grid max-w-[900px] items-start gap-4 px-4 pb-6 pt-2 md:grid-cols-2 md:px-7 md:pt-4">
        <section className="flex flex-col gap-3 rounded-[18px] bg-card p-4 md:p-5">
          <h2 className="text-xl">Moi</h2>
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              save({ username: name.trim() });
            }}
          >
            <FormField label="Nom">
              <div className="flex gap-2">
                <Input aria-label="Nom" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} required />
                <Button type="submit" variant="secondary" disabled={!name.trim() || name.trim() === profile?.username}>Enregistrer</Button>
              </div>
            </FormField>
          </form>
          <FormField label="Régime : les recettes s'ouvrent déjà filtrées">
            <SelectField label="Régime" value={profile?.diet ?? 'none'} onChange={(event) => save({ diet: event.target.value as Diet })}>
              {[...new Labels().Diets()].reverse().map(([diet, label]) => <option key={diet} value={diet}>{label}</option>)}
            </SelectField>
          </FormField>
          <p className="text-sm text-muted-foreground">Connecté avec {user?.email}</p>
          <Button variant="outline" className="self-start" onClick={signOut}>
            <LogOut />
            Se déconnecter
          </Button>
        </section>
        <PasswordForm email={user?.email ?? ''} />
      </div>
    </>
  );
};

export default Profile;
