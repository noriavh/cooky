import type { ProductStats } from '@/hooks/useJournalHistory';

export const ScoreBar = ({ stats }: { stats: ProductStats }) => (
  <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-muted">
    <div className="h-full bg-green-500" style={{ width: `${stats.greenPct}%` }} />
    <div className="h-full bg-orange-400" style={{ width: `${stats.orangePct}%` }} />
    <div className="h-full bg-red-500" style={{ width: `${stats.redPct}%` }} />
  </div>
);

const ProductStatsRow = ({ stats, onClick }: { stats: ProductStats; onClick: () => void }) => {
  const isScored = stats.green + stats.orange + stats.red > 0;
  return (
    <button type="button" onClick={onClick} className="flex w-full flex-col gap-2 border-t border-line px-1 py-2.5 text-left first:border-t-0 hover:bg-accent">
      <span className="flex w-full items-baseline justify-between gap-3">
        <span className="truncate font-semibold">{stats.productName}</span>
        <span className="flex-none text-[13.5px] text-muted-foreground">
          {stats.total} fois{stats.unscored > 0 && `, ${stats.unscored} sans score`}
        </span>
      </span>
      {isScored && (
        <span className="flex w-full items-center gap-3">
          <ScoreBar stats={stats} />
          <span className="w-[72px] flex-none text-right text-[13px] text-muted-foreground">{Math.round(stats.redPct)} % rouge</span>
        </span>
      )}
    </button>
  );
};

export default ProductStatsRow;
