import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, SearchField, SelectField } from '@/components/common/Controls';
import ProductStatsRow from '@/components/journal/ProductStatsRow';
import BackHeader from '@/components/layout/BackHeader';
import { SearchText } from '@/domain/SearchText';
import { useJournalProductStats } from '@/hooks/useJournalHistory';
import type { ProductStats } from '@/hooks/useJournalHistory';

type SortKey = 'redPct' | 'total' | 'name' | 'lastDate';

const SORTS: Record<SortKey, { label: string; compare: (a: ProductStats, b: ProductStats) => number }> = {
  redPct: { label: 'Le plus de rouge', compare: (a, b) => b.redPct - a.redPct || b.red - a.red || b.total - a.total },
  total: { label: 'Le plus souvent', compare: (a, b) => b.total - a.total },
  lastDate: { label: 'Le plus récent', compare: (a, b) => b.lastDate.localeCompare(a.lastDate) },
  name: { label: 'Nom', compare: (a, b) => a.productName.localeCompare(b.productName, 'fr') },
};

const JournalHistory = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('redPct');
  const { data: stats = [], isLoading } = useJournalProductStats();

  const shown = useMemo(() => {
    const searched = new SearchText(query);
    return stats.filter((row) => searched.IsEmpty() || searched.IsWithin(row.productName)).sort(SORTS[sort].compare);
  }, [stats, query, sort]);

  return (
    <div className="max-w-3xl">
      <BackHeader to="/journal" title="Historique" />
      <div className="flex flex-col gap-3 px-4 pb-6 pt-1 md:px-7">
        <div className="flex gap-2">
          <SearchField label="Rechercher" value={query} onChange={setQuery} className="flex-1" />
          <SelectField label="Trier" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            {Object.entries(SORTS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </SelectField>
        </div>
        {shown.length > 0 && (
          <div className="rounded-[18px] bg-card px-3 py-1">
            {shown.map((row) => <ProductStatsRow key={row.productId} stats={row} onClick={() => navigate(`/journal/history/${row.productId}`)} />)}
          </div>
        )}
        {!isLoading && shown.length === 0 && <EmptyState title={stats.length === 0 ? 'Rien de noté pour le moment' : 'Aucun produit ne correspond'} />}
      </div>
    </div>
  );
};

export default JournalHistory;
