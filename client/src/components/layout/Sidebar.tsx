import type { ComponentType } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/cn';
import { paths } from '../../routes/paths';
import type { UserRole } from '../../types/auth';
import {
  AdminIcon,
  DashboardIcon,
  LogoMarkIcon,
  ProfileIcon,
  ProvidersIcon,
  ServicesIcon,
  type IconProps,
} from '../ui/icons';

interface NavItem {
  to: string;
  label: string;
  Icon: ComponentType<IconProps>;
  roles?: UserRole[]; // if set, only these roles see the item
}

const NAV_ITEMS: NavItem[] = [
  { to: paths.dashboard, label: 'Dashboard', Icon: DashboardIcon },
  { to: paths.services, label: 'Services', Icon: ServicesIcon },
  { to: paths.providers, label: 'Providers', Icon: ProvidersIcon },
  { to: paths.profile, label: 'Profile', Icon: ProfileIcon },
  { to: paths.admin, label: 'Admin', Icon: AdminIcon, roles: ['admin'] },
];

export function Sidebar() {
  const { user } = useAuth();
  const items = NAV_ITEMS.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  return (
    <aside aria-label="Primary" className="flex flex-col bg-forest px-4 py-4 text-cream md:w-[248px] md:flex-none md:px-[18px] md:py-7">
      <div className="flex items-center gap-3 px-1.5">
        <span className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] border-[1.5px] border-gold text-gold-soft">
          <LogoMarkIcon />
        </span>
        <span className="font-serif text-xl font-semibold leading-[1.15]">
          AfyaHome
          <br />
          Care
        </span>
      </div>

      <nav aria-label="Main" className="mt-4 flex gap-1 overflow-x-auto md:mt-9 md:flex-col">
        {items.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === paths.dashboard}
            className={({ isActive }: { isActive: boolean }) =>
              cn(
                'flex items-center gap-3 whitespace-nowrap rounded-[10px] px-3.5 py-3 text-[15px] font-medium transition-colors',
                isActive ? 'bg-cream/15 text-white [&>svg]:text-gold-soft' : 'text-[#d9e3db] hover:bg-cream/10',
              )
            }
          >
            <Icon className="h-5 w-5 flex-none" />
            {label}
          </NavLink>
        ))}
      </nav>

      <p className="mt-auto hidden border-t border-cream/15 px-2 pt-4 text-[13px] leading-normal text-[#c7d3ca] md:block">
        Licensed doctors and nurses, at home.
      </p>
    </aside>
  );
}
