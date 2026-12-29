import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUserFamily } from '@/hooks/useFamilies';
import { useRecipe, useUpdateRecipe } from '@/hooks/useRecipes';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '@/components/recipes/ImageUpload';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const RecipePhoto = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: recipe, isLoading } = useRecipe(id);
  const { data: family, isLoading: familyLoading } = useUserFamily();
  const updateRecipe = useUpdateRecipe();

  if (isLoading || familyLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" aria-label="Chargement" />
      </div>
    );
  }

  const isEditable = !!recipe && (recipe.owner_id === user?.id || (!!family && recipe.family_id === family.id));

  if (!isEditable) {
    return <p className="text-center text-muted-foreground py-16">Cette recette est introuvable ou tu ne peux pas la modifier.</p>;
  }

  const savePhoto = async (url: string) => {
    try {
      await updateRecipe.mutateAsync({ id: recipe.id, image_url: url || null });
    } catch {
      toast({
        title: 'Photo non enregistrée',
        description: "La photo n'a pas pu être liée à la recette. Réessaie.",
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-4">
      <Button variant="ghost" asChild>
        <Link to={`/recipes/${recipe.id}`}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voir la recette
        </Link>
      </Button>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-display">Photo de « {recipe.title} »</CardTitle>
          <CardDescription>La photo est enregistrée dès que tu la choisis (5 Mo maximum).</CardDescription>
        </CardHeader>
        <CardContent>
          <ImageUpload value={recipe.image_url ?? undefined} onChange={savePhoto} />
        </CardContent>
      </Card>
    </div>
  );
};

export default RecipePhoto;
