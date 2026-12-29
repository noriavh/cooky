import { useState } from 'react';
import { ArrowDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SearchField } from '@/components/common/Controls';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import { ProductCatalog } from '@/domain/ProductCatalog';
import type { Product } from '@/domain/Rows';
import { useMergeProducts, usePreviewMerge, useProducts } from '@/hooks/useProducts';
import type { MergePreview } from '@/hooks/useProducts';
import { showFailure } from '@/lib/failure';

const MergePanel = ({ product, onClose }: { product: Product; onClose: () => void }) => {
  const { data: products = [] } = useProducts();
  const previewMerge = usePreviewMerge();
  const mergeProducts = useMergeProducts();
  const [query, setQuery] = useState(product.name.split(' ')[0]);
  const [preview, setPreview] = useState<MergePreview | null>(null);
  const found = new ProductCatalog(products.filter((other) => other.id !== product.id)).Matches(query, 12);

  const choose = (target: Product) =>
    previewMerge.mutate({ sourceId: product.id, targetId: target.id }, { onSuccess: setPreview, onError: showFailure("L'aperçu a échoué") });

  const merge = () =>
    preview &&
    mergeProducts.mutate(preview, {
      onSuccess: () => {
        toast.success(`« ${preview.source.name} » fusionné dans « ${preview.target.name} »`);
        onClose();
      },
      onError: showFailure("La fusion n'a pas eu lieu"),
    });

  if (preview) {
    return (
      <Panel open onClose={onClose} title="Confirmer la fusion">
        <div className="flex flex-col items-center gap-2 py-2 text-center">
          <p className="w-full rounded-[13px] bg-destructive/10 px-3 py-3 font-semibold text-destructive line-through">{preview.source.name}</p>
          <ArrowDown className="h-5 w-5 text-muted-foreground" />
          <p className="w-full rounded-[13px] bg-secondary px-3 py-3 font-semibold text-deep">
            {preview.target.name}
            <span className="block text-sm font-normal">{preview.target.aisle}</span>
          </p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          « {preview.source.name} » est supprimé. {preview.recipes > 0 ? `Il est remplacé dans ${preview.recipes} recette${preview.recipes > 1 ? 's' : ''}, les courses, les essentiels et le journal.` : 'Il est remplacé dans les courses, les essentiels et le journal.'}{' '}
          {preview.months_copied && 'Ses mois de saison sont repris. '}C'est définitif.
        </p>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" size="lg" onClick={() => setPreview(null)}>Retour</Button>
          <Button size="lg" className="flex-1" disabled={mergeProducts.isPending} onClick={merge}>
            {mergeProducts.isPending && <Loader2 className="animate-spin" />}
            Fusionner
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel open onClose={onClose} title={`Fusionner « ${product.name} »`} tall>
      <p className="mb-2 text-sm text-muted-foreground">Choisis le produit à garder.</p>
      <SearchField label="Chercher un produit" value={query} onChange={setQuery} autoFocus className="h-[46px] flex-none border-input" />
      <div className="mt-2 min-h-0 overflow-y-auto">
        {found.length === 0 && <p className="px-2.5 py-3 text-sm text-muted-foreground">Aucun autre produit à ce nom.</p>}
        {found.map((other) => (
          <button
            key={other.id}
            type="button"
            disabled={previewMerge.isPending}
            onClick={() => choose(other)}
            className="flex h-[46px] w-full items-center justify-between gap-2.5 rounded-[11px] px-2.5 text-left hover:bg-accent"
          >
            <span className="truncate font-semibold">{other.name}</span>
            <span className="flex-none text-[13px] text-muted-foreground">{other.aisles.name}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
};

export default MergePanel;
