import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, RefreshCw, Scissors, XCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { appointmentService } from '../../services/appointmentService';
import { extractApiError } from '../../services/apiClient';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { CustomerBooking } from '../../types';
import { formatDisplayDate, formatTime12Hour, normalizeStatus } from '../../utils/formatting';

type StatusTab = 'upcoming' | 'completed' | 'cancelled';

export function BookingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<StatusTab>('upcoming');
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [pendingCancel, setPendingCancel] = useState<CustomerBooking | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!user?.email) {
      setErrorMessage('Your login email is missing. Please sign in again.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const list = await appointmentService.getCustomerAppointments(user.email);
      setBookings(list);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Could not load your appointments.'));
    } finally {
      setIsLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const counts = useMemo(() => {
    return bookings.reduce(
      (acc, item) => {
        const key = normalizeStatus(item.status);
        if (key === 'upcoming') acc.upcoming += 1;
        else if (key === 'completed') acc.completed += 1;
        else if (key === 'cancelled') acc.cancelled += 1;
        return acc;
      },
      { upcoming: 0, completed: 0, cancelled: 0 }
    );
  }, [bookings]);

  const visibleBookings = useMemo(
    () => bookings.filter((item) => normalizeStatus(item.status) === activeTab),
    [bookings, activeTab]
  );

  const handleConfirmCancel = async () => {
    if (!pendingCancel || !user?.email) return;
    setIsCancelling(true);
    try {
      const res = await appointmentService.cancelAppointment({
        email: user.email,
        service: pendingCancel.service,
        appointment_date: pendingCancel.appointment_date,
        appointment_time: pendingCancel.appointment_time,
      });
      showToast(res.message || 'Appointment cancelled.', 'success');
      setPendingCancel(null);
      setActiveTab('cancelled');
      await loadBookings();
    } catch (err) {
      showToast(extractApiError(err, 'Could not cancel this appointment.'), 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const tabs: Array<{ key: StatusTab; label: string; count: number }> = [
    { key: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { key: 'completed', label: 'Completed', count: counts.completed },
    { key: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#6e2961]/75 uppercase">
            Your Salon Visits
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">
            My Appointments
          </h1>
          {!isLoading && !errorMessage && (
            <p className="mt-1 text-sm text-[#5a4f61]">
              {bookings.length} appointment{bookings.length === 1 ? '' : 's'} in your history
            </p>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadBookings()}
          loading={isLoading}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh
        </Button>
      </header>

      <div
        className="grid grid-cols-3 gap-2 rounded-full border border-white/80 bg-white/80 p-1.5 shadow-xs"
        role="tablist"
        aria-label="Filter appointments by status"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-full px-3 py-2.5 text-center text-xs font-bold transition-all cursor-pointer sm:text-sm ${
                active
                  ? 'bg-[#12101a] text-white shadow'
                  : 'text-[#5a4f61] hover:bg-[#fff0f7] hover:text-[#6e2961]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`ml-1.5 inline-flex rounded-full px-1.5 py-0.5 text-[11px] ${
                  active ? 'bg-white/20 text-white' : 'bg-[#f4dce8] text-[#6e2961]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <NoticeBanner tone="error" title="Could not load appointments">
          {errorMessage}
        </NoticeBanner>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : visibleBookings.length === 0 ? (
        <Card className="py-12 text-center">
          <Calendar className="mx-auto h-10 w-10 text-[#6e2961]/70" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-[#12101a]">
            {activeTab === 'upcoming'
              ? 'Nothing booked yet'
              : activeTab === 'completed'
                ? 'No completed visits yet'
                : 'No cancelled appointments'}
          </h2>
          <p className="mt-1.5 text-sm text-[#5a4f61]">
            {activeTab === 'upcoming'
              ? 'Your upcoming salon appointments will appear here.'
              : activeTab === 'completed'
                ? 'Completed appointments will appear here.'
                : 'Appointments you cancel will appear here.'}
          </p>
          <div className="mt-6">
            <Link
              to="/customer/salon"
              className="inline-flex items-center gap-2 rounded-full bg-[#12101a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2a2438]"
            >
              <Scissors className="h-4 w-4" aria-hidden="true" />
              Explore Salon Services
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleBookings.map((booking, idx) => (
            <Card
              key={`${booking.service}-${booking.appointment_date}-${booking.appointment_time}-${idx}`}
              className="flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#6e2961] uppercase">
                    <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
                    Salon Appointment
                  </span>
                  <StatusBadge status={booking.status} />
                </div>

                <h2 className="mt-3 text-xl font-extrabold text-[#12101a]">{booking.service}</h2>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#5a4f61]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
                    {formatDisplayDate(booking.appointment_date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
                    {formatTime12Hour(booking.appointment_time)}
                  </span>
                </div>
              </div>

              {activeTab === 'upcoming' && (
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => setPendingCancel(booking)}
                  leftIcon={<XCircle className="h-4 w-4 text-rose-600" />}
                  className="!border-rose-200 !text-rose-700 hover:!bg-rose-50"
                >
                  Cancel Appointment
                </Button>
              )}

              {activeTab === 'completed' && (
                <Link
                  to="/customer/book"
                  state={{ service: booking.service }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#12101a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2a2438]"
                >
                  Book This Service Again
                </Link>
              )}
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingCancel)}
        title="Cancel this appointment?"
        description={
          pendingCancel
            ? `Are you sure you want to cancel ${pendingCancel.service} on ${formatDisplayDate(pendingCancel.appointment_date)} at ${formatTime12Hour(pendingCancel.appointment_time)}?`
            : ''
        }
        confirmLabel="Cancel Appointment"
        cancelLabel="Keep Booking"
        variant="danger"
        loading={isCancelling}
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => setPendingCancel(null)}
      />
    </div>
  );
}
