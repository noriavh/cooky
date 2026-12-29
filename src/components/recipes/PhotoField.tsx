import { useEffect, useMemo, useRef } from 'react';
import { Camera, Image as ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import RecipePhotoFrame from './RecipePhotoFrame';

interface PhotoFieldProps {
  url: string | null;
  file: File | null;
  onPick: (file: File) => void;
  onRemove: () => void;
  isSaving?: boolean;
  className?: string;
}

const PhotoField = ({ url, file, onPick, onRemove, isSaving = false, className }: PhotoFieldProps) => {
  const input = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const shown = preview ?? url;

  return (
    <div className={cn('relative overflow-hidden rounded-[18px]', className)}>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Photo de la recette"
        className="sr-only"
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = '';
          if (picked) onPick(picked);
        }}
      />
      {shown ? (
        <>
          <RecipePhotoFrame src={shown} iconSize={48} className="h-full w-full" />
          <div className="absolute inset-x-2 bottom-2 flex justify-between">
            <button type="button" onClick={() => input.current?.click()} className="flex h-9 items-center gap-[7px] rounded-[11px] bg-white px-3 text-sm font-semibold">
              <ImageIcon className="h-4 w-4" />
              Changer
            </button>
            <button type="button" aria-label="Retirer la photo" onClick={onRemove} className="grid h-9 w-9 place-items-center rounded-[11px] bg-white text-destructive">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed [border-color:hsl(var(--dashed))] font-semibold text-primary hover:bg-accent"
        >
          <Camera className="h-7 w-7" />
          Ajouter une photo
        </button>
      )}
      {isSaving && (
        <span className="absolute inset-0 grid place-items-center bg-deep/45 text-white">
          <Loader2 className="h-8 w-8 animate-spin" aria-label="Envoi de la photo" />
        </span>
      )}
    </div>
  );
};

export default PhotoField;
