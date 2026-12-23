import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { authService } from '../../services/authService';
import { extractApiError } from '../../services/apiClient';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';

export function DeleteAccountPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [typedEmail, setTypedEmail] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const matchesAccountEmail =
    Boolean(user?.email) &&
    typedEmail.trim().toLowerCase() === (user?.email ?? '').trim().toLowerCase();

  const handleDelete = async () => {
    if (!user?.email) {
      setErrorMessage('Your login email is missing. Please log in again.');
      return;
    }

    setErrorMessage('');
    setIsDeleting(true);
    try {
      const res = await authService.deleteAccount(user.email);
      logout();
      showToast(res.message || 'Your account has been deleted.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      setErrorMessage(extractApiError(err, 'Could not delete your account.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 animate-fade-in">
      <Link
        to="/customer/profile"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e2961] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Profile
      </Link>

      <Card className="space-y-5 border-rose-200 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertTriangle className="h-8 w-8" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-[#12101a]">Delete Account</h1>
          <p className="mt-2 text-sm text-[#5a4f61] leading-relaxed">
            This action is permanent. All of your appointments, password reset codes, and account details for{' '}
            <strong className="text-[#12101a]">{user?.email}</strong> will be deleted from the database.
          </p>
        </div>

        {errorMessage && <NoticeBanner tone="error">{errorMessage}</NoticeBanner>}

        <NoticeBanner tone="warning" title="Backend authorization note">
          The existing `deleteaccount.php` endpoint accepts an email without verifying a server session. The web app locks this action strictly to your currently signed-in email.
        </NoticeBanner>

        <div>
          <label htmlFor="confirm-delete-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            Type your email to confirm
          </label>
          <input
            id="confirm-delete-email"
            type="email"
            value={typedEmail}
            onChange={(e) => setTypedEmail(e.target.value)}
            placeholder={user?.email || 'your@email.com'}
            className="w-full rounded-full border border-rose-200 bg-white px-5 py-3 text-sm text-[#12101a] focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button
            variant="danger"
            fullWidth
            disabled={!matchesAccountEmail}
            onClick={() => setConfirmOpen(true)}
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            Delete My Account
          </Button>
          <Link
            to="/customer/profile"
            className="inline-flex w-full items-center justify-center rounded-full border border-[#12101a]/25 bg-white px-5 py-2.5 text-sm font-semibold text-[#12101a] hover:bg-[#fff0f7]"
          >
            Cancel
          </Link>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Permanently delete your account?"
        description="This cannot be undone. All bookings linked to your account will also be removed."
        confirmLabel="Yes, Delete Account"
        cancelLabel="Cancel"
        variant="danger"
        loading={isDeleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
