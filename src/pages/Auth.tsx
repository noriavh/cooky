import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { FormField } from '@/components/common/Controls';
import AuthFrame from '@/components/layout/AuthFrame';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ReturnPath } from '@/lib/ReturnPath';

const Auth = () => {
  const { signIn, user } = useAuth();
  const [searchParams] = useSearchParams();
  const [isForgotten, setIsForgotten] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  if (user) return <Navigate to={new ReturnPath(searchParams.get('next')).Value()} replace />;

  const login = async () => {
    const { error } = await signIn(email.trim(), password);
    if (!error) return;
    setMessage(error.message === 'Invalid login credentials' ? 'Email ou mot de passe incorrect.' : 'La connexion a échoué. Réessaie dans un instant.');
  };

  const sendLink = async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setMessage(error ? "L'email n'est pas parti. Réessaie dans quelques minutes." : 'Si ce compte existe, un email vient de partir. Ouvre le lien qu’il contient.');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    setMessage('');
    await (isForgotten ? sendLink() : login());
    setIsBusy(false);
  };

  return (
    <AuthFrame title={isForgotten ? 'Mot de passe oublié' : 'Connexion'} detail={isForgotten ? 'Tu recevras un lien pour en choisir un nouveau.' : undefined}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <FormField label="Email">
          <Input type="email" aria-label="Email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </FormField>
        {!isForgotten && (
          <FormField label="Mot de passe">
            <PasswordInput aria-label="Mot de passe" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </FormField>
        )}
        {message && <p role="status" className="text-sm font-medium">{message}</p>}
        <Button type="submit" size="lg" className="mt-1" disabled={isBusy}>{isForgotten ? 'Envoyer le lien' : 'Se connecter'}</Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setIsForgotten(!isForgotten);
            setMessage('');
          }}
        >
          {isForgotten ? 'Revenir à la connexion' : 'Mot de passe oublié ?'}
        </Button>
      </form>
    </AuthFrame>
  );
};

export default Auth;
