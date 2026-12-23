import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutGrid, LogOut, ShieldCheck, UserCircle2 } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { useAuth } from '../store/AuthContext';
import { useToast } from '../store/ToastContext';
import { getInitials } from '../utils/formatting';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { to: '/admin/profile', label: 'Admin Profile', icon: UserCircle2 },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('Signed out of the admin portal.', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen salon-workspace-bg flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#e8bfd4] bg-[#161326] text-white z-30">
        <div className="flex items-center gap-3 px-6 py-6 border-b border-white/10">
          <BrandMark size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-black tracking-[0.14em] text-[#ffe685]">SMART SALON</p>
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-200">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Admin Console
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Admin navigation">
          {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#f26ba6] to-[#ad3375] text-white shadow-lg shadow-black/25'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white/10 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f26ba6] text-xs font-bold text-white">
              {getInitials(user?.username || 'Admin')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{user?.username || 'Administrator'}</p>
              <p className="truncate text-xs text-pink-200/90">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-[#161326] px-4 py-3 text-white lg:hidden">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" className="!h-9 !w-9 !rounded-xl" />
            <div>
              <p className="text-xs font-black tracking-[0.14em] text-[#ffe685]">SMART SALON</p>
              <p className="text-[11px] text-pink-200">Admin Console</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log Out"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Log Out
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-10 lg:py-8 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Mobile admin bottom bar */}
      <nav
        aria-label="Mobile admin navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-white/10 bg-[#161326] px-4 pb-[env(safe-area-inset-bottom)] text-white lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-2">
          {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-semibold transition-colors ${
                  isActive ? 'text-[#ffe685]' : 'text-white/65'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
