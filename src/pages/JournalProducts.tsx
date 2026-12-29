import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, SearchField } from '@/components/common/Controls';
import BackHeader from '@/components/layout/BackHeader';
import { SearchText } from '@/domain/SearchText';
import { useJournalProductStats } from '@/hooks/useJournalHistory';
import { PRODUCT_STATUS_LABELS, SCORE_COLORS, productStatus } from '@/lib/journal';
import type { ProductStatus } from '@/lib/journal';
import { cn } from '@/lib/utils';

const STATUSES: ProductStatus[] = ['red', 'orange', 'green', 'unscored'];

const JournalProducts = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data: stats = [], isLoading } = useJournalProductStats();

  const groups = useMemo(() => {
    const searched = new SearchText(query);
    const shown = stats
      .filter((row) => searched.IsEmpty() || searched.IsWithin(row.productName))
      .sort((a, b) => a.productName.localeCompare(b.productName, 'fr'));
    return STATUSES.map((status) => ({ status, rows: shown.filter((row) => productStatus(row) === status) })).filter((group) => group.rows.length > 0);
  }, [stats, query]);

  return (
    <div className="max-w-3xl">
      <BackHeader to="/journal" title="Produits par score" />
      <div className="flex flex-col gap-3 px-4 pb-6 pt-1 md:px-7">
        <SearchField label="Rechercher" value={query} onChange={setQuery} />
        {groups.map(({ status, rows }) => (
          <section key={status} className="rounded-[18px] bg-card px-3.5 pb-1.5 pt-3">
            <h2 className="mb-1 flex items-center gap-2 text-lg">
              <span className={cn('h-3 w-3 rounded-full', status === 'unscored' ? 'border border-input bg-muted' : SCORE_COLORS[status])} />
              {PRODUCT_STATUS_LABELS[status]}
            </h2>
            {rows.map((row) => (
              <button
                key={row.productId}
                type="button"
                onClick={() => navigate(`/journal/products/${row.productId}`)}
                className="flex min-h-11 w-full items-center justify-between gap-3 border-t border-line text-left hover:bg-accent"
              >
                <span className="truncate">{row.productName}</span>
                <span className="flex-none text-[13.5px] text-muted-foreground">{row.total} fois</span>
              </button>
            ))}
          </section>
        ))}
        {!isLoading && groups.length === 0 && <EmptyState title={stats.length === 0 ? 'Rien de noté pour le moment' : 'Aucun produit ne correspond'} />}
      </div>
    </div>
  );
};

export default JournalProducts;
