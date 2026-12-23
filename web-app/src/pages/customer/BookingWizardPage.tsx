import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Receipt,
  Scissors,
  Smartphone,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import {
  PAYMENT_OPTIONS,
  SALON_INFO,
  SALON_SERVICES,
  STANDARD_TIME_SLOTS,
  calculateDiscount,
  getServicePrice,
} from '../../data/salonData';
import { appointmentService } from '../../services/appointmentService';
import { extractApiError } from '../../services/apiClient';
import { loadRazorpayCheckoutScript, paymentService } from '../../services/paymentService';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import { formatCurrency, formatDisplayDate, formatTime12Hour, getTodayIsoDate } from '../../utils/formatting';

interface LocationState {
  service?: string;
  price?: number;
}

type WizardStep = 1 | 2 | 3 | 4;

export function BookingWizardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const initialState = (location.state as LocationState | null) ?? {};
  const defaultService =
    SALON_SERVICES.some((s) => s.name === initialState.service)
      ? (initialState.service as string)
      : SALON_SERVICES[0].name;

  const [step, setStep] = useState<WizardStep>(1);
  const [selectedService, setSelectedService] = useState(defaultService);
  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate());
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedPayment, setSelectedPayment] = useState('Cash on Delivery');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedId, setConfirmedId] = useState<number | null>(null);
  const [confirmedPaymentId, setConfirmedPaymentId] = useState<string | null>(null);

  const basePrice = getServicePrice(selectedService);
  const discount = calculateDiscount(basePrice);
  const totalAmount = Math.max(0, basePrice - discount);

  const stepLabels = ['Service & Date', 'Time Slot', 'Review', 'Payment'];

  const handleConfirmBooking = async () => {
    setErrorMessage('');

    if (!user?.email) {
      setErrorMessage('Your login email is missing. Please sign in again.');
      return;
    }

    if (selectedPayment === 'Cash on Delivery') {
      setIsSubmitting(true);
      try {
        const response = await appointmentService.createAppointment({
          user_email: user.email,
          service: selectedService,
          appointment_date: selectedDate,
          appointment_time: selectedTime,
          hairstyle_image: '',
          address: SALON_INFO.address,
          payment_option: selectedPayment,
        });
        setConfirmedPaymentId(null);
        setConfirmedId(response.appointment_id ?? 0);
        showToast('Appointment booked successfully!', 'success');
      } catch (err) {
        setErrorMessage(extractApiError(err, 'Could not save your booking. Please try again.'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const onlineMethod = selectedPayment as 'UPI' | 'Debit / Credit Card';
    setIsSubmitting(true);
    try {
      const order = await paymentService.createOrder({
        user_email: user.email,
        service: selectedService,
        appointment_date: selectedDate,
        appointment_time: selectedTime,
        hairstyle_image: '',
        address: SALON_INFO.address,
        payment_option: onlineMethod,
      });
      await loadRazorpayCheckoutScript();

      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout could not be initialized.');
      }

      let callbackHandled = false;

      const razorpay = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: SALON_INFO.name,
        description: `${selectedService} Appointment`,
        order_id: order.order_id,
        prefill: {
          name: user.username || undefined,
          email: user.email,
        },
        method: {
          upi: onlineMethod === 'UPI',
          card: onlineMethod === 'Debit / Credit Card',
          netbanking: false,
          wallet: false,
          emi: false,
          paylater: false,
        },
        theme: {
          color: '#6e2961',
        },
        handler: (paymentResponse) => {
          callbackHandled = true;
          void (async () => {
            try {
              const verified = await paymentService.verifyAndBook({
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
                user_email: user.email,
              });
              setConfirmedPaymentId(verified.payment_id ?? paymentResponse.razorpay_payment_id);
              setConfirmedId(verified.appointment_id ?? 0);
              showToast('Payment verified and appointment booked!', 'success');
            } catch (verifyErr) {
              setErrorMessage(
                extractApiError(
                  verifyErr,
                  'Payment verification is pending or failed. Your booking was not confirmed.'
                )
              );
            } finally {
              setIsSubmitting(false);
            }
          })();
        },
        modal: {
          ondismiss: () => {
            if (!callbackHandled) {
              void paymentService.recordFailure({
                razorpay_order_id: order.order_id,
                user_email: user.email,
                status: 'cancelled',
                reason: 'Customer closed Razorpay checkout',
              });
              setIsSubmitting(false);
              showToast('Payment was cancelled before completion.', 'info');
            }
          },
        },
      });

      razorpay.on('payment.failed', (failure) => {
        callbackHandled = true;
        const desc =
          failure.error?.description || 'Online payment failed. Please try again or choose Cash on Delivery.';
        void paymentService.recordFailure({
          razorpay_order_id: order.order_id,
          user_email: user.email,
          status: 'failed',
          reason: desc,
        });
        setIsSubmitting(false);
        setErrorMessage(desc);
      });

      razorpay.open();
    } catch (err) {
      setIsSubmitting(false);
      setErrorMessage(
        extractApiError(err, 'Could not start online payment. Please try again or use Cash on Delivery.')
      );
    }
  };

  if (confirmedId !== null) {
    return (
      <div className="mx-auto max-w-xl animate-fade-in">
        <Card className="text-center p-8 sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-[#12101a]">Appointment Confirmed</h1>
          <p className="mt-2 text-sm text-[#5a4f61]">
            The server saved your appointment{confirmedId > 0 ? ` (ID #${confirmedId})` : ''} with status{' '}
            <strong className="text-[#12101a]">Upcoming</strong>.
          </p>

          <dl className="mt-6 space-y-2.5 rounded-2xl bg-[#fff5fa] p-5 text-left text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#5a4f61]">Service</dt>
              <dd className="font-bold text-[#12101a]">{selectedService}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5a4f61]">Date</dt>
              <dd className="font-semibold text-[#12101a]">{formatDisplayDate(selectedDate)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5a4f61]">Time</dt>
              <dd className="font-semibold text-[#12101a]">{formatTime12Hour(selectedTime)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5a4f61]">Payment option</dt>
              <dd className="font-semibold text-[#12101a]">{selectedPayment}</dd>
            </div>
            {confirmedPaymentId && (
              <div className="flex justify-between gap-4">
                <dt className="text-[#5a4f61]">Payment ID</dt>
                <dd className="font-mono text-xs font-semibold text-emerald-700">{confirmedPaymentId}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-t border-[#f0d1e1] pt-2.5">
              <dt className="font-bold text-[#12101a]">
                {confirmedPaymentId ? 'Amount paid (verified)' : 'Amount due at salon'}
              </dt>
              <dd className="font-extrabold text-[#6e2961]">{formatCurrency(totalAmount)}</dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button variant="primary" onClick={() => navigate('/customer/bookings')}>
              View My Bookings
            </Button>
            <Button variant="outline" onClick={() => navigate('/customer/home')}>
              Back to Home
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/customer/salon"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e2961] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to {SALON_INFO.name}
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">
            Book Appointment
          </h1>
        </div>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Booking progress">
        {stepLabels.map((label, idx) => {
          const stepNum = (idx + 1) as WizardStep;
          const isCurrent = step === stepNum;
          const isDone = step > stepNum;
          return (
            <li
              key={label}
              className={`rounded-2xl border px-3 py-2.5 text-center transition-colors ${
                isCurrent
                  ? 'border-[#6e2961] bg-[#6e2961] text-white'
                  : isDone
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-[#efd4e2] bg-white/80 text-[#75667c]'
              }`}
            >
              <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">
                Step {stepNum}
              </span>
              <span className="block truncate text-xs font-bold">{label}</span>
            </li>
          );
        })}
      </ol>

      {errorMessage && <NoticeBanner tone="error">{errorMessage}</NoticeBanner>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {step === 1 && (
            <Card className="space-y-5">
              <h2 className="text-lg font-extrabold text-[#12101a]">Choose Service &amp; Date</h2>

              <div>
                <label htmlFor="book-service" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
                  Service
                </label>
                <select
                  id="book-service"
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full rounded-2xl border border-[#e6cad8] bg-white px-4 py-3 text-sm font-semibold text-[#12101a] focus:border-[#6e2961] focus:outline-none"
                >
                  {SALON_SERVICES.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} — {formatCurrency(item.price)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="book-date" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
                  Choose Date
                </label>
                <input
                  id="book-date"
                  type="date"
                  min={getTodayIsoDate()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-2xl border border-[#e6cad8] bg-white px-4 py-3 text-sm font-semibold text-[#12101a] focus:border-[#6e2961] focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!selectedDate}
                  onClick={() => setStep(2)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Show Timings
                </Button>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#12101a]">Select Time</h2>
                <p className="mt-1 text-xs text-[#5a4f61]">
                  Choose a preferred appointment time at {SALON_INFO.name}.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {STANDARD_TIME_SLOTS.map((slot) => {
                  const active = selectedTime === slot.value;
                  return (
                    <button
                      key={slot.value}
                      type="button"
                      onClick={() => setSelectedTime(slot.value)}
                      className={`rounded-2xl border px-4 py-3.5 text-sm font-bold transition-all cursor-pointer ${
                        active
                          ? 'border-[#12101a] bg-[#12101a] text-white shadow-md'
                          : 'border-[#e6cad8] bg-white text-[#12101a] hover:border-[#6e2961] hover:bg-[#fff0f7]'
                      }`}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <Button variant="outline" onClick={() => setStep(1)} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!selectedTime}
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Review Booking
                </Button>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card className="space-y-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#12101a] text-white">
                  <Scissors className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-[#6e2961] uppercase">
                    Almost ready
                  </p>
                  <h2 className="text-xl font-extrabold text-[#12101a]">Review your booking</h2>
                </div>
              </div>

              <div className="grid gap-4 rounded-2xl bg-[#fff5fa] p-4 sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 text-[#6e2961]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-[#5a4f61]">Date</p>
                    <p className="text-sm font-bold text-[#12101a]">{formatDisplayDate(selectedDate)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 text-[#6e2961]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-[#5a4f61]">Time</p>
                    <p className="text-sm font-bold text-[#12101a]">{formatTime12Hour(selectedTime)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6e2961]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-semibold text-[#5a4f61]">Appointment address</p>
                    <p className="text-sm font-bold text-[#12101a]">{SALON_INFO.address}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <Button variant="outline" onClick={() => setStep(2)} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => setStep(4)}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Continue to Payment
                </Button>
              </div>
            </Card>
          )}

          {step === 4 && (
            <Card className="space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#12101a]">Payment Options</h2>
                <p className="mt-1 text-xs text-[#5a4f61]">
                  Choose a supported payment method to finalize your appointment.
                </p>
              </div>

              <div className="space-y-3" role="radiogroup" aria-label="Payment method">
                {PAYMENT_OPTIONS.map((option) => {
                  const Icon =
                    option.id === 'Cash on Delivery'
                      ? Banknote
                      : option.id === 'UPI'
                        ? Smartphone
                        : CreditCard;
                  const active = selectedPayment === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={!option.supported}
                      onClick={() => option.supported && setSelectedPayment(option.id)}
                      className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                        !option.supported
                          ? 'cursor-not-allowed border-[#e9dce3] bg-slate-50/80 opacity-75'
                          : active
                            ? 'cursor-pointer border-[#6e2961] bg-[#fff0f7] ring-2 ring-[#6e2961]/20'
                            : 'cursor-pointer border-[#e6cad8] bg-white hover:border-[#6e2961]/50'
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          option.supported
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#12101a]">{option.label}</span>
                          {!option.supported && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 uppercase">
                              Unavailable on Web
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#5a4f61] leading-relaxed">{option.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setStep(3)}
                  disabled={isSubmitting}
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                  Back
                </Button>
                <Button
                  variant="success"
                  size="lg"
                  loading={isSubmitting}
                  onClick={() => void handleConfirmBooking()}
                  leftIcon={<Lock className="h-4 w-4" />}
                >
                  {selectedPayment === 'Cash on Delivery'
                    ? `Confirm Booking · ${formatCurrency(totalAmount)}`
                    : `Pay with ${selectedPayment === 'UPI' ? 'UPI' : 'Card'} · ${formatCurrency(totalAmount)}`}
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Sticky price summary sidebar */}
        <aside className="lg:col-span-4">
          <Card className="lg:sticky lg:top-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#12101a]">Price Details</h3>
              <Receipt className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
            </div>

            <dl className="space-y-2.5 border-y border-[#f3dce8] py-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5a4f61]">Service</dt>
                <dd className="font-bold text-[#12101a] text-right">{selectedService}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5a4f61]">Service amount</dt>
                <dd className="font-semibold text-[#12101a]">{formatCurrency(basePrice)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5a4f61]">Smart Salon discount</dt>
                <dd className="font-semibold text-emerald-700">
                  {discount > 0 ? `−${formatCurrency(discount)}` : formatCurrency(0)}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#12101a]">Total to pay</span>
              <span className="text-2xl font-extrabold text-[#6e2961]">{formatCurrency(totalAmount)}</span>
            </div>

            <p className="text-[11px] text-[#5a4f61] leading-relaxed">
              Includes the Smart Salon instant discount at {SALON_INFO.name}.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
