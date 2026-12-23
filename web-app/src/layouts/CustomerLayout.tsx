import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Calendar, Home, LogOut, Scissors, Sparkles, User } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { useAuth } from '../store/AuthContext';
import { useToast } from '../store/ToastContext';
import { getInitials } from '../utils/formatting';

const NAV_ITEMS = [
  { to: '/customer/home', label: 'Home', shortLabel: 'Home', icon: Home },
  { to: '/customer/salon', label: 'My Salon', shortLabel: 'Salon', icon: Scissors },
  { to: '/customer/bookings', label: 'Bookings', shortLabel: 'Bookings', icon: Calendar },
  { to: '/customer/try-on', label: 'Try Hairstyles', shortLabel: 'Try-On', icon: Sparkles },
  { to: '/customer/profile', label: 'Profile', shortLabel: 'Profile', icon: User },
];

export function CustomerLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('Signed out of Smart Salon.', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen salon-workspace-bg flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#f2c9dd] bg-white/90 backdrop-blur-md z-30">
        <div className="flex items-center gap-3 px-6 py-6 border-b border-[#f7dce9]">
          <BrandMark size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-black tracking-[0.14em] text-[#121733]">SMART SALON</p>
            <p className="truncate text-[11px] font-semibold text-[#6e2961]">Customer Portal</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Customer navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all ${
                  isActive
                    ? 'salon-plum-gradient text-white shadow-md shadow-[#6e2961]/20'
                    : 'text-[#4e3f55] hover:bg-[#fff0f7] hover:text-[#6e2961]'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#f7dce9] p-4">
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-[#fff0f7] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6e2961] text-xs font-bold text-white">
              {getInitials(user?.username || 'Guest')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#12101a]">{user?.username || 'Guest'}</p>
              <p className="truncate text-xs text-[#6e2961]">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#12101a]/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#12101a] hover:bg-[#12101a] hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Compact mobile/tablet top header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#f2c9dd]/80 bg-white/85 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" className="!h-9 !w-9 !rounded-xl" />
            <div>
              <p className="text-xs font-black tracking-[0.14em] text-[#121733]">SMART SALON</p>
              <p className="text-[11px] font-medium text-[#6e2961]">Hi, {user?.username || 'Guest'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log Out"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0f7] px-3 py-1.5 text-xs font-semibold text-[#6e2961] hover:bg-[#ffe1ef] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Log Out
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-10 lg:py-8 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Mobile / tablet bottom navigation bar matching iOS Tabbar */}
      <nav
        aria-label="Mobile customer navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[#f2c9dd] bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV_ITEMS.map(({ to, shortLabel, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-[#6e2961]' : 'text-[#75667c]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-[#ffe1ef] text-[#6e2961]' : ''
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span>{shortLabel}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
