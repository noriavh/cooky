import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useLocation, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/Controls';
import { ScoreBar } from '@/components/journal/ProductStatsRow';
import BackHeader from '@/components/layout/BackHeader';
import { useJournalProductHistory, useJournalProductStats } from '@/hooks/useJournalHistory';
import { SCORE_COLORS, SCORE_LABELS, UNSCORED_LABEL, slotLabel } from '@/lib/journal';
import { cn } from '@/lib/utils';

const shortDate = (date: string) => format(parseISO(date), 'd MMM yyyy', { locale: fr });

const JournalProductDetail = () => {
  const { productId = '' } = useParams<{ productId: string }>();
  const { pathname } = useLocation();
  const { data: allStats = [] } = useJournalProductStats();
  const { data: history = [], isLoading } = useJournalProductHistory(productId);
  const stats = allStats.find((row) => row.productId === productId);
  const isScored = !!stats && stats.green + stats.orange + stats.red > 0;

  return (
    <div className="max-w-3xl">
      <BackHeader to={pathname.startsWith('/journal/products') ? '/journal/products' : '/journal/history'} title={stats?.productName ?? 'Produit'} />
      <div className="flex flex-col gap-3 px-4 pb-6 pt-1 md:px-7">
        {stats && (
          <section className="flex flex-col gap-2 rounded-[18px] bg-card p-4">
            <p className="text-sm text-muted-foreground">
              {stats.total} fois, du {shortDate(stats.firstDate)} au {shortDate(stats.lastDate)}
            </p>
            {isScored && (
              <div className="flex">
                <ScoreBar stats={stats} />
              </div>
            )}
            <p className="text-sm">
              {isScored ? `${Math.round(stats.greenPct)} % vert, ${Math.round(stats.orangePct)} % orange, ${Math.round(stats.redPct)} % rouge` : 'Aucun repas scoré'}
            </p>
          </section>
        )}
        {history.length > 0 && (
          <div className="rounded-[18px] bg-card px-4 py-1">
            {history.map((entry) => (
              <div key={entry.itemId} className="flex items-start gap-3 border-t border-line py-2.5 first:border-t-0">
                <span
                  role="img"
                  aria-label={entry.score ? SCORE_LABELS[entry.score] : UNSCORED_LABEL}
                  className={cn('mt-1.5 h-3 w-3 flex-none rounded-full', entry.score ? SCORE_COLORS[entry.score] : 'border border-input bg-muted')}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium first-letter:uppercase">
                    {format(parseISO(entry.date), 'EEEE d MMMM yyyy', { locale: fr })}, {slotLabel(entry.slotType, entry.slotName).toLowerCase()}
                  </p>
                  {entry.sourceRecipeTitle && <p className="text-sm text-muted-foreground">{entry.sourceRecipeTitle}</p>}
                  {entry.note && <p className="text-sm">{entry.note}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
        {!isLoading && history.length === 0 && <EmptyState title="Rien de noté pour ce produit" />}
      </div>
    </div>
  );
};

export default JournalProductDetail;
