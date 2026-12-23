import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getServicePrice } from '../../data/salonData';
import { appointmentService } from '../../services/appointmentService';
import { extractApiError, resolveMediaUrl } from '../../services/apiClient';
import { useToast } from '../../store/ToastContext';
import type { AdminAppointment } from '../../types';
import {
  formatCurrency,
  formatDisplayDate,
  formatTime12Hour,
  normalizeStatus,
} from '../../utils/formatting';

export function AdminAppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const preloaded = (location.state as { booking?: AdminAppointment } | null)?.booking ?? null;
  const [booking, setBooking] = useState<AdminAppointment | null>(
    preloaded && String(preloaded.id) === String(id) ? preloaded : null
  );
  const [isLoading, setIsLoading] = useState(!booking);
  const [isUpdating, setIsUpdating] = useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const fetchBooking = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setErrorMessage('');
    try {
      const list = await appointmentService.getAllAppointmentsAdmin();
      const match = list.find((item) => String(item.id) === String(id)) ?? null;
      if (!match) {
        setErrorMessage('Appointment not found.');
      }
      setBooking(match);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Could not load appointment details.'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!booking) {
      void fetchBooking();
    }
  }, [booking, fetchBooking]);

  const handleMarkCompleted = async () => {
    if (!booking) return;
    setIsUpdating(true);
    setErrorMessage('');
    try {
      const res = await appointmentService.updateAppointmentStatus(booking.id, 'Completed');
      showToast(res.message || 'Status updated to Completed.', 'success');
      setConfirmCompleteOpen(false);
      setBooking((prev) => (prev ? { ...prev, status: 'Completed' } : prev));
    } catch (err) {
      setConfirmCompleteOpen(false);
      setErrorMessage(extractApiError(err, 'Could not update booking status.'));
    } finally {
      setIsUpdating(false);
    }
  };

  const price = booking ? getServicePrice(booking.service) : 0;
  const imageUrl = resolveMediaUrl(booking?.hairstyle_image);
  const isCompleted = booking ? normalizeStatus(booking.status) === 'completed' : false;

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e2961] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">
          Booking Details
        </h1>
      </div>

      {errorMessage && <NoticeBanner tone="error">{errorMessage}</NoticeBanner>}

      {isLoading ? (
        <Skeleton className="h-72" />
      ) : booking ? (
        <Card className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f3dce8] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6e2961]">
                Booking #{booking.id}
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#12101a]">
                {booking.service}
              </h2>
            </div>
            <StatusBadge status={booking.status} />
          </div>

          {imageUrl && (
            <div className="overflow-hidden rounded-2xl bg-[#f7ebf1]">
              <img
                src={imageUrl}
                alt="Customer hairstyle reference"
                className="max-h-72 w-full object-contain"
              />
            </div>
          )}

          <dl className="divide-y divide-[#f6e4ee] text-sm">
            {[
              ['Customer', booking.customer_name || 'Customer'],
              ['Customer Email', booking.user_email],
              ['Service', booking.service],
              ['Estimated Price (Local Catalog)', price > 0 ? formatCurrency(price) : '—'],
              ['Date', formatDisplayDate(booking.appointment_date)],
              ['Time', formatTime12Hour(booking.appointment_time)],
              ['Address', booking.address || 'Not provided'],
              ['Payment Option', booking.payment_option || 'Not provided'],
              ['Status', booking.status],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <dt className="font-medium text-[#5a4f61]">{label}</dt>
                <dd className="font-bold text-[#12101a] sm:text-right break-all">{value}</dd>
              </div>
            ))}
          </dl>

          <NoticeBanner tone="warning" className="!py-2.5 !px-3.5 text-xs">
            `update_appointment_status.php` does not verify an admin session server-side, and blocks updates only when the appointment is already marked `Completed`.
          </NoticeBanner>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-between">
            <Button variant="outline" onClick={() => navigate('/admin/dashboard')}>
              Back to List
            </Button>
            {!isCompleted && (
              <Button
                variant="success"
                size="lg"
                onClick={() => setConfirmCompleteOpen(true)}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Mark as Completed
              </Button>
            )}
          </div>
        </Card>
      ) : null}

      <ConfirmDialog
        open={confirmCompleteOpen}
        title="Mark booking as Completed?"
        description="Once marked as Completed, the PHP API prevents further status changes on this appointment."
        confirmLabel="Mark Completed"
        cancelLabel="Cancel"
        variant="success"
        loading={isUpdating}
        onConfirm={() => void handleMarkCompleted()}
        onClose={() => setConfirmCompleteOpen(false)}
      />
    </div>
  );
}
