import { useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Loader2, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ReturnPath } from '@/lib/ReturnPath';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import cookyLogo from '@/assets/cooky-logo.png';

const allowedActions = [
  'Lire, créer et modifier tes recettes et leurs photos',
  'Lire, créer et modifier tes produits (et les produits globaux si tu es administrateur)',
  'Lire et modifier ta liste de courses, y compris retirer des articles',
];

const forbiddenActions = [
  'Supprimer une recette ou un produit',
  'Accéder à ton journal alimentaire',
];

const OAuthConsent = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const authorizationId = searchParams.get('authorization_id') ?? '';
  const [isLeaving, setIsLeaving] = useState(false);

  const { data: request, error } = useQuery({
    queryKey: ['oauth-authorization', authorizationId, user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
      if (error) throw error;
      if (!('authorization_id' in data)) window.location.assign((data as { redirect_url: string }).redirect_url);
      return data as typeof data & { redirect_uri?: string };
    },
    enabled: !!user && !!authorizationId,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const decision = useMutation({
    mutationFn: async (approved: boolean) => {
      const options = { skipBrowserRedirect: true };
      const { data, error } = approved
        ? await supabase.auth.oauth.approveAuthorization(authorizationId, options)
        : await supabase.auth.oauth.denyAuthorization(authorizationId, options);
      if (error) throw error;
      return data.redirect_url;
    },
    onSuccess: (redirectUrl) => {
      setIsLeaving(true);
      window.location.assign(redirectUrl);
    },
  });

  if (!loading && !user) {
    return <Navigate to={new ReturnPath(`${location.pathname}${location.search}`).LoginPath()} replace />;
  }

  const isInvalid = !authorizationId || !!error || !!decision.error;
  const isReady = !!request && 'authorization_id' in request;
  const isBusy = decision.isPending || isLeaving;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-card">
        {isInvalid ? (
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-display">Demande expirée ou invalide</CardTitle>
            <CardDescription>Relance la connexion à Cooky depuis l'application d'où tu viens.</CardDescription>
          </CardHeader>
        ) : !isReady ? (
          <CardContent className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" aria-label="Chargement" />
          </CardContent>
        ) : (
          <>
            <CardHeader className="items-center text-center">
              <img src={cookyLogo} alt="Cooky" className="w-16 h-16 object-contain" />
              <CardTitle className="text-2xl font-display">
                Autoriser « {request.client.name} » à accéder à ton compte Cooky ?
              </CardTitle>
              <CardDescription>Connecté en tant que {request.user.email}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <ul className="space-y-2">
                {allowedActions.map((action) => (
                  <li key={action} className="flex gap-2">
                    <Check className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                    {action}
                  </li>
                ))}
                {forbiddenActions.map((action) => (
                  <li key={action} className="flex gap-2 text-muted-foreground">
                    <X className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>Non autorisé : {action.charAt(0).toLowerCase() + action.slice(1)}</span>
                  </li>
                ))}
              </ul>
              {request.redirect_uri && (
                <p className="rounded-md bg-muted p-3">
                  Tu seras renvoyé vers <strong className="break-all">{new URL(request.redirect_uri).host}</strong>.
                  Refuse si tu ne reconnais pas cette adresse ou si tu n'as pas lancé cette connexion.
                </p>
              )}
            </CardContent>
            <CardFooter className="flex gap-3">
              <Button variant="outline" className="flex-1" disabled={isBusy} onClick={() => decision.mutate(false)}>
                Refuser
              </Button>
              <Button className="flex-1" disabled={isBusy} onClick={() => decision.mutate(true)}>
                {isBusy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Autoriser
              </Button>
            </CardFooter>
          </>
        )}
      </Card>
    </main>
  );
};

export default OAuthConsent;
