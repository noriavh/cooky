import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/Controls';
import PhotoField from '@/components/recipes/PhotoField';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useRecipe, useSaveRecipePhoto } from '@/hooks/useRecipes';
import { RecipePhotoFile, StoredPhoto } from '@/lib/RecipePhotoFile';
import { showFailure } from '@/lib/failure';

const RecipePhoto = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: recipe, isLoading } = useRecipe(id);
  const savePhoto = useSaveRecipePhoto();
  const [isSaving, setIsSaving] = useState(false);

  if (isLoading) {
    return (
      <div className="grid min-h-[60dvh] place-items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Chargement" />
      </div>
    );
  }
  if (!recipe) return <EmptyState title="Cette recette n'existe pas ou plus" />;

  const save = async (file: File | null) => {
    setIsSaving(true);
    try {
      const imageUrl = file ? await new RecipePhotoFile(file, user?.id ?? '').PublicUrl() : null;
      await savePhoto.mutateAsync({ id: recipe.id, imageUrl });
      if (recipe.image_url) void new StoredPhoto(recipe.image_url).Discard();
      toast.success(file ? 'Photo enregistrée' : 'Photo retirée');
    } catch (error) {
      showFailure("La photo n'a pas été enregistrée")(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-3 p-4">
      <Button asChild variant="ghost" className="-ml-3 self-start">
        <Link to={`/recipes/${recipe.id}`}>
          <ArrowLeft />
          Voir la recette
        </Link>
      </Button>
      <h1 className="text-2xl">Photo de « {recipe.title} »</h1>
      <p className="text-muted-foreground">Elle est enregistrée dès que tu la choisis.</p>
      <PhotoField url={recipe.image_url} file={null} onPick={save} onRemove={() => save(null)} isSaving={isSaving} className="aspect-[4/3]" />
    </div>
  );
};

export default RecipePhoto;
