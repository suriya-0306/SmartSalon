import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Camera,
  Lock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  Trash2,
  User,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { Skeleton } from '../../components/ui/Skeleton';
import { extractApiError, resolveMediaUrl } from '../../services/apiClient';
import { profileService } from '../../services/profileService';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { UserProfile } from '../../types';
import { getInitials } from '../../utils/formatting';

export function ProfilePage() {
  const { user, updateUsername, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!user?.email) {
      setErrorMessage('Your login email is missing. Please sign in again.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await profileService.getProfile(user.email);
      setProfile(data);
      setImageLoadFailed(false);
      if (data.username) updateUsername(data.username);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Could not load your profile.'));
    } finally {
      setIsLoading(false);
    }
  }, [user?.email, updateUsername]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user?.email) return;

    const previewUrl = URL.createObjectURL(file);
    setLocalPreview(previewUrl);
    setImageLoadFailed(false);
    setIsUploading(true);
    setErrorMessage('');

    try {
      const uploadedPath = await profileService.uploadProfileImage(user.email, file);
      setProfile((prev) =>
        prev ? { ...prev, profile_image: uploadedPath } : prev
      );
      setLocalPreview(null);
      showToast('Profile photo updated successfully.', 'success');
    } catch (err) {
      setLocalPreview(null);
      const message = extractApiError(err, 'Photo upload failed.');
      setErrorMessage(message);
      showToast(message, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out of Smart Salon.', 'info');
    navigate('/login', { replace: true });
  };

  const resolvedAvatar = localPreview || (!imageLoadFailed ? resolveMediaUrl(profile?.profile_image) : null);

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#6e2961]/75 uppercase">Account</p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">My Profile</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadProfile()}
          loading={isLoading}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh Profile
        </Button>
      </header>

      {errorMessage && <NoticeBanner tone="error">{errorMessage}</NoticeBanner>}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex flex-col items-center text-center">
          {isLoading && !profile ? (
            <div className="w-full space-y-4 flex flex-col items-center py-6">
              <Skeleton className="h-28 w-28 !rounded-full" />
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-52" />
            </div>
          ) : (
            <>
              <div className="relative">
                {resolvedAvatar ? (
                  <img
                    src={resolvedAvatar}
                    alt={`${profile?.username || user?.username || 'User'} profile photo`}
                    onError={() => setImageLoadFailed(true)}
                    className="h-28 w-28 rounded-full border-4 border-[#ffe1ef] object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#ffe1ef] bg-gradient-to-br from-[#6e2961] to-[#ad3375] text-3xl font-extrabold text-white shadow-md">
                    {getInitials(profile?.username || user?.username || 'S')}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                  aria-label="Upload profile image"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  aria-label="Change profile photo"
                  className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#12101a] text-white shadow hover:bg-[#6e2961] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <h2 className="mt-4 text-xl font-extrabold text-[#12101a]">
                {profile?.username || user?.username || 'Customer'}
              </h2>
              <p className="mt-1 inline-flex rounded-full bg-[#fff0f7] px-3 py-1 text-xs font-bold text-[#6e2961] capitalize">
                {user?.role || 'customer'} account
              </p>

              <p className="mt-3 text-xs text-[#5a4f61]">
                {isUploading
                  ? 'Uploading photo…'
                  : 'JPG, PNG, or WEBP up to 5 MB.'}
              </p>
            </>
          )}
        </Card>

        <div className="lg:col-span-7 space-y-5">
          <Card className="space-y-4">
            <h2 className="text-base font-extrabold text-[#12101a]">Profile Details</h2>

            <dl className="divide-y divide-[#f3dce8] text-sm">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="inline-flex items-center gap-2 text-[#5a4f61]">
                  <User className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
                  Username
                </dt>
                <dd className="font-bold text-[#12101a]">{profile?.username || user?.username || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="inline-flex items-center gap-2 text-[#5a4f61]">
                  <Mail className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
                  Email
                </dt>
                <dd className="font-bold text-[#12101a] break-all">{profile?.email || user?.email || '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="inline-flex items-center gap-2 text-[#5a4f61]">
                  <Phone className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
                  Phone
                </dt>
                <dd className="font-bold text-[#12101a]">{profile?.phone || 'Not provided'}</dd>
              </div>
            </dl>
          </Card>

          <Card className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/customer/bookings"
              className="flex items-center justify-center gap-2 rounded-full border border-[#12101a]/20 bg-white px-4 py-3 text-sm font-bold text-[#12101a] hover:bg-[#fff0f7]"
            >
              <Calendar className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
              My Bookings
            </Link>
            <Link
              to="/reset-password"
              className="flex items-center justify-center gap-2 rounded-full border border-[#12101a]/20 bg-white px-4 py-3 text-sm font-bold text-[#12101a] hover:bg-[#fff0f7]"
            >
              <Lock className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
              Reset Password
            </Link>
            <Button
              variant="primary"
              fullWidth
              onClick={handleLogout}
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              Log Out
            </Button>
            <Link
              to="/customer/delete-account"
              className="flex items-center justify-center gap-2 rounded-full border-2 border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete Account
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
