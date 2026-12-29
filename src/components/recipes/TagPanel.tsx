import { useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Tag } from '@/domain/Rows';
import { useCreateTag, useDeleteTag, useRenameTag, useTags } from '@/hooks/useReferences';
import { SearchText } from '@/domain/SearchText';
import { showFailure } from '@/lib/failure';
import { cn } from '@/lib/utils';

interface TagPanelProps {
  open: boolean;
  onClose: () => void;
  selected?: string[];
  onPick: (tag: Tag) => void;
}

const TagPanel = ({ open, onClose, selected = [], onPick }: TagPanelProps) => {
  const { data: tags = [] } = useTags();
  const createTag = useCreateTag();
  const renameTag = useRenameTag();
  const deleteTag = useDeleteTag();
  const [name, setName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [doomed, setDoomed] = useState<Tag | null>(null);

  const create = (event: React.FormEvent) => {
    event.preventDefault();
    const known = tags.find((tag) => new SearchText(name).Names(tag.name));
    setName('');
    if (known) return onPick(known);
    createTag.mutate(name.trim(), { onSuccess: onPick, onError: showFailure("Le tag n'a pas été créé") });
  };

  const rename = (tag: Tag, written: string) => {
    if (!written.trim() || written.trim() === tag.name) return;
    renameTag.mutate({ ...tag, name: written.trim() }, { onError: showFailure("Le tag n'a pas été renommé") });
  };

  const close = () => {
    setIsEditing(false);
    onClose();
  };

  return (
    <Panel open={open} onClose={close} title="Tags">
      <div className="min-h-0 overflow-y-auto">
        {isEditing ? (
          tags.map((tag) => (
            <div key={tag.id} className="flex items-center gap-1 py-1">
              <Input defaultValue={tag.name} aria-label={`Renommer ${tag.name}`} maxLength={40} onBlur={(event) => rename(tag, event.target.value)} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} />
              <Button variant="danger" size="icon" aria-label={`Supprimer ${tag.name}`} onClick={() => setDoomed(tag)}>
                <Trash2 />
              </Button>
            </div>
          ))
        ) : (
          <div className="flex flex-wrap gap-x-1.5">
            {tags.map((tag) => {
              const on = selected.includes(tag.id);
              return (
                <button key={tag.id} type="button" aria-pressed={on} onClick={() => onPick(tag)} className="flex h-11 items-center">
                  <span className={cn('flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium', on ? 'bg-primary text-white' : 'bg-muted')}>
                    {on && <Check className="h-3.5 w-3.5" />}
                    {tag.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <form onSubmit={create} className="mt-3 flex gap-2">
        <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nouveau tag" aria-label="Nouveau tag" maxLength={40} />
        <Button type="submit" variant="secondary" disabled={!name.trim() || createTag.isPending}>
          <Plus />
          Créer
        </Button>
      </form>
      <Button variant="ghost" className="mt-1 self-start px-3 text-sm" onClick={() => setIsEditing(!isEditing)}>
        <Pencil className="!size-4" />
        {isEditing ? 'Terminé' : 'Renommer ou supprimer des tags'}
      </Button>
      <ConfirmDialog
        open={!!doomed}
        onClose={() => setDoomed(null)}
        onConfirm={() => doomed && deleteTag.mutate(doomed.id, { onError: showFailure("Le tag n'a pas été supprimé") })}
        title={`Supprimer le tag « ${doomed?.name ?? ''} » ?`}
        message="Il sera retiré de toutes les recettes. Les recettes restent."
        action="Supprimer"
      />
    </Panel>
  );
};

export default TagPanel;
