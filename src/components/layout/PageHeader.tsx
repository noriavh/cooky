import type { ReactNode } from 'react';
import { AlignJustify, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ActionMenu from '@/components/common/ActionMenu';
import { Mascot } from '@/components/common/Mascot';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/hooks/useProfile';
import Avatar from './Avatar';

interface PageHeaderProps {
  title: string;
  detail?: string;
  mark?: ReactNode;
  children?: ReactNode;
}

const AccountMenu = () => {
  const { signOut } = useAuth();
  const { data: profile } = useProfile();
  const navigate = useNavigate();
  return (
    <ActionMenu
      trigger={
        <button type="button" aria-label="Mon compte et menu" className="grid h-11 w-11 flex-none place-items-center rounded-xl md:hidden">
          <Avatar name={profile?.username ?? ''} />
        </button>
      }
      actions={[
        { icon: AlignJustify, label: 'Mes rayons', onSelect: () => navigate('/aisles') },
        { icon: User, label: 'Mon profil', onSelect: () => navigate('/profile') },
        { icon: LogOut, label: 'Déconnexion', onSelect: signOut },
      ]}
    />
  );
};

const PageHeader = ({ title, detail, mark, children }: PageHeaderProps) => (
  <div className="flex items-center gap-2 pl-4 pr-1.5 pt-2 md:flex-wrap md:gap-x-4 md:gap-y-2.5 md:px-7 md:pt-[18px]">
    {mark ?? (
      <span className="md:hidden">
        <Mascot size={34} />
      </span>
    )}
    <h1 className="text-[23px] leading-tight md:text-[29px]">{title}</h1>
    <span className="flex-1 truncate pt-1 text-[13.5px] text-muted-foreground md:flex-none md:pt-1.5 md:text-[15px]">{detail}</span>
    {children}
    <AccountMenu />
  </div>
);

export default PageHeader;
