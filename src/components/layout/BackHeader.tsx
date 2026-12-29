import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const BackHeader = ({ to, title }: { to: string; title: string }) => (
  <div className="flex items-center gap-1 px-1.5 pt-2 md:px-4 md:pt-[18px]">
    <Button asChild variant="ghost" size="icon" aria-label="Retour">
      <Link to={to}>
        <ArrowLeft className="!size-5" />
      </Link>
    </Button>
    <h1 className="truncate text-[23px] leading-tight md:text-[29px]">{title}</h1>
  </div>
);

export default BackHeader;
