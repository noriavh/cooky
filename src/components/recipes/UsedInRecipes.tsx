import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { Recipe } from '@/domain/Rows';
import RecipePhotoFrame from './RecipePhotoFrame';

const UsedInRecipes = ({ recipes }: { recipes: Recipe[] }) => {
  if (recipes.length === 0) return null;
  return (
    <section className="mt-5">
      <h2 className="mb-2 text-[17px]">Utilisée dans</h2>
      {recipes.map((recipe) => (
        <Link key={recipe.id} to={`/recipes/${recipe.id}`} className="flex min-h-[62px] items-center gap-3 border-t border-border py-1.5 hover:text-primary">
          <RecipePhotoFrame src={recipe.image_url} iconSize={22} className="h-[46px] w-[46px] flex-none rounded-[10px]" />
          <span className="line-clamp-2 min-w-0 flex-1 font-semibold leading-tight">{recipe.title}</span>
          <ChevronRight className="h-[18px] w-[18px] flex-none text-muted-foreground" />
        </Link>
      ))}
    </section>
  );
};

export default UsedInRecipes;
