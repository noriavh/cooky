import { BiteMarks } from '@/domain/BiteMarks';

const COOKIE = 'M71.12 11.40A44 44 0 1 0 93.18 41.53A11 11 0 0 1 80.20 26.00A10 10 0 0 1 71.12 11.40Z';

const SmallFace = () => (
  <>
    <circle cx="33" cy="46" r="7.6" fill="#17402B" />
    <circle cx="63" cy="46" r="7.6" fill="#17402B" />
    <path d="M38 61Q48 73 58 61" fill="none" stroke="#17402B" strokeWidth="6.6" strokeLinecap="round" />
    <circle cx="22" cy="60" r="5.6" fill="#F0A58C" />
    <circle cx="74" cy="60" r="5.6" fill="#F0A58C" />
    <circle cx="44" cy="20" r="4.6" fill="#17402B" />
  </>
);

const LargeFace = () => (
  <>
    <circle cx="35" cy="48" r="6.4" fill="#17402B" />
    <circle cx="63" cy="48" r="6.4" fill="#17402B" />
    <path d="M41 60Q49 70 57 60" fill="none" stroke="#17402B" strokeWidth="5" strokeLinecap="round" />
    <circle cx="26" cy="61" r="4.6" fill="#F0A58C" />
    <circle cx="72" cy="61" r="4.6" fill="#F0A58C" />
    <circle cx="45" cy="22" r="3.8" fill="#17402B" />
    <circle cx="30" cy="79" r="3.4" fill="#17402B" />
    <circle cx="66" cy="82" r="3.8" fill="#17402B" />
    <circle cx="20" cy="36" r="3" fill="#17402B" />
  </>
);

export const Mascot = ({ size }: { size: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="4 4 92 92" className="block flex-none">
    <path d={COOKIE} fill="#8CBF6A" />
    {size <= 48 ? <SmallFace /> : <LargeFace />}
  </svg>
);

export const ShoppingCookie = ({ size, done, total }: { size: number; done: number; total: number }) => {
  const marks = new BiteMarks(done, total);
  return (
    <svg role="img" aria-label={marks.Label()} width={size} height={size} viewBox="4 4 92 92" className="block flex-none">
      <circle cx="50" cy="50" r="44" fill="#8CBF6A" />
      <SmallFace />
      {marks.Visible().map((bite) => (
        <circle key={`${bite.x}-${bite.y}`} cx={bite.x} cy={bite.y} r={bite.r} fill="#F6F8F3" />
      ))}
    </svg>
  );
};
