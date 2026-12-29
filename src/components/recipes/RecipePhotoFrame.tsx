import { useState } from 'react';
import { ChefHat } from 'lucide-react';
import { cn } from '@/lib/utils';

const RecipePhotoFrame = ({ src, className, iconSize = 28 }: { src: string | null; className?: string; iconSize?: number }) => {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) {
    return (
      <span className={cn('grid place-items-center bg-secondary text-primary', className)}>
        <ChefHat style={{ width: iconSize, height: iconSize }} strokeWidth={1.6} />
      </span>
    );
  }
  return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(src)} className={cn('block bg-border object-cover', className)} />;
};

export default RecipePhotoFrame;
