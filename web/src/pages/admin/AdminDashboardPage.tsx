import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  ChevronRight,
  ListChecks,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getServicePrice } from '../../data/salonData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { appointmentService } from '../../services/appointmentService';
import { extractApiError } from '../../services/apiClient';
import type { AdminAppointment } from '../../types';
import {
  formatCurrency,
  formatDisplayDate,
  formatTime12Hour,
  normalizeStatus,
} from '../../utils/formatting';

type FilterStatus = 'all' | 'upcoming' | 'completed' | 'cancelled';

export function AdminDashboardPage() {
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebouncedValue(searchQuery, 200);

  const loadAppointments = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const list = await appointmentService.getAllAppointmentsAdmin();
      setAppointments(list);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Could not load salon bookings.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  const stats = useMemo(() => {
    let completed = 0;
    let upcoming = 0;
    let cancelled = 0;
    for (const item of appointments) {
      const s = normalizeStatus(item.status);
      if (s === 'completed') completed += 1;
      else if (s === 'upcoming') upcoming += 1;
      else if (s === 'cancelled') cancelled += 1;
    }
    return { total: appointments.length, completed, upcoming, cancelled };
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return appointments.filter((item) => {
      if (statusFilter !== 'all' && normalizeStatus(item.status) !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (item.customer_name || '').toLowerCase().includes(q) ||
        item.user_email.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.appointment_date.toLowerCase().includes(q) ||
        String(item.id).includes(q)
      );
    });
  }, [appointments, statusFilter, debouncedQuery]);

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#6e2961]/75 uppercase">
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#5a4f61]">
            All customer bookings fetched live from `get_appointments.php`.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadAppointments()}
          loading={isLoading}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh
        </Button>
      </header>

      <NoticeBanner tone="warning" title="Backend authorization gap (read before deploying)">
        This view is gated in the React UI by your verified `login.php` admin role, but the existing PHP endpoints (`get_appointments.php`, `update_appointment_status.php`) do <strong>not</strong> verify a server-side session or role. Add server-side auth before any public deployment.
      </NoticeBanner>

      {/* Live counts computed strictly from API records */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4" aria-label="Booking summary">
        <Card className="!p-4 sm:!p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5a4f61]">Total</span>
            <ListChecks className="h-4 w-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[#12101a]">
            {isLoading ? '—' : stats.total}
          </p>
        </Card>
        <Card className="!p-4 sm:!p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5a4f61]">Upcoming</span>
            <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">
            {isLoading ? '—' : stats.upcoming}
          </p>
        </Card>
        <Card className="!p-4 sm:!p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5a4f61]">Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {isLoading ? '—' : stats.completed}
          </p>
        </Card>
        <Card className="!p-4 sm:!p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5a4f61]">Cancelled</span>
            <Calendar className="h-4 w-4 text-rose-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-rose-700">
            {isLoading ? '—' : stats.cancelled}
          </p>
        </Card>
      </section>

      {/* Search & filter bar */}
      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer, email, service, or date…"
              aria-label="Search appointments"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#12101a] placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
            {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={statusFilter === key}
                onClick={() => setStatusFilter(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition-colors cursor-pointer ${
                  statusFilter === key
                    ? 'bg-[#161326] text-white'
                    : 'bg-[#fff0f7] text-[#6e2961] hover:bg-[#ffe1ef]'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {errorMessage && <NoticeBanner tone="error">{errorMessage}</NoticeBanner>}

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="py-10 text-center">
            <Calendar className="mx-auto h-9 w-9 text-[#6e2961]/60" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-[#12101a]">No bookings found.</p>
            <p className="mt-1 text-xs text-[#5a4f61]">
              {searchQuery || statusFilter !== 'all'
                ? 'Try clearing your search or status filter.'
                : 'New customer bookings will appear here automatically.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#f0d8e4] text-[11px] font-bold uppercase tracking-wider text-[#6e2961]">
                    <th className="py-3 pr-4">ID</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Service</th>
                    <th className="py-3 pr-4">Date &amp; Time</th>
                    <th className="py-3 pr-4">Est. Price</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f6e4ee]">
                  {filteredAppointments.map((booking) => {
                    const estPrice = getServicePrice(booking.service);
                    return (
                      <tr key={String(booking.id)} className="hover:bg-[#fff8fb] transition-colors">
                        <td className="py-3.5 pr-4 font-semibold text-[#5a4f61]">#{booking.id}</td>
                        <td className="py-3.5 pr-4">
                          <p className="font-bold text-[#12101a]">{booking.customer_name || 'Customer'}</p>
                          <p className="text-xs text-[#5a4f61]">{booking.user_email}</p>
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-[#12101a]">{booking.service}</td>
                        <td className="py-3.5 pr-4 text-xs text-[#5a4f61]">
                          <p className="font-semibold text-[#12101a]">
                            {formatDisplayDate(booking.appointment_date)}
                          </p>
                          <p>{formatTime12Hour(booking.appointment_time)}</p>
                        </td>
                        <td className="py-3.5 pr-4 font-bold text-[#6e2961]">
                          {estPrice > 0 ? formatCurrency(estPrice) : '—'}
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={booking.status} />
                        </td>
                        <td className="py-3.5 text-right">
                          <Link
                            to={`/admin/appointments/${encodeURIComponent(String(booking.id))}`}
                            state={{ booking }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#fff0f7] px-3 py-1.5 text-xs font-bold text-[#6e2961] hover:bg-[#6e2961] hover:text-white transition-colors"
                          >
                            View
                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="space-y-3 md:hidden">
              {filteredAppointments.map((booking) => {
                const estPrice = getServicePrice(booking.service);
                return (
                  <Link
                    key={String(booking.id)}
                    to={`/admin/appointments/${encodeURIComponent(String(booking.id))}`}
                    state={{ booking }}
                    className="block rounded-2xl border border-[#efd4e2] bg-white p-4 shadow-xs hover:border-[#ad3375]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#12101a]">
                          {booking.customer_name || 'Customer'}
                        </p>
                        <p className="text-xs text-[#5a4f61]">{booking.service}</p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-[#5a4f61]">
                      <span>
                        {formatDisplayDate(booking.appointment_date)} ·{' '}
                        {formatTime12Hour(booking.appointment_time)}
                      </span>
                      <span className="font-bold text-[#6e2961]">
                        {estPrice > 0 ? formatCurrency(estPrice) : '—'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
