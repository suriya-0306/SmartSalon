import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, LogOut, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { extractApiError, resolveMediaUrl } from '../../services/apiClient';
import { profileService } from '../../services/profileService';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import type { UserProfile } from '../../types';
import { getInitials } from '../../utils/formatting';

export function AdminProfilePage() {
  const { user, logout, updateUsername } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [imageError, setImageError] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!user?.email) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await profileService.getProfile(user.email);
      setProfile(data);
      setImageError(false);
      if (data.username) updateUsername(data.username);
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Could not load admin profile.'));
    } finally {
      setIsLoading(false);
    }
  }, [user?.email, updateUsername]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user?.email) return;

    setIsUploading(true);
    setErrorMessage('');
    try {
      const imageUrl = await profileService.uploadProfileImage(user.email, file);
      setProfile((prev) => (prev ? { ...prev, profile_image: imageUrl } : prev));
      setImageError(false);
      showToast('Admin profile photo updated.', 'success');
    } catch (err) {
      setErrorMessage(extractApiError(err, 'Could not upload photo.'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out of Smart Salon.', 'info');
    navigate('/login', { replace: true });
  };

  const avatarUrl = !imageError ? resolveMediaUrl(profile?.profile_image) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#6e2961]/75 uppercase">
            Smart Salon
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">
            Admin Profile
          </h1>
          <p className="mt-1 text-sm text-[#5a4f61]">Manage your administrator account.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadProfile()}
          loading={isLoading}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh
        </Button>
      </header>

      {errorMessage && <NoticeBanner tone="error">{errorMessage}</NoticeBanner>}

      <Card className="flex flex-col items-center text-center p-8">
        <div className="relative">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="Admin profile"
              onError={() => setImageError(true)}
              className="h-28 w-28 rounded-full border-4 border-[#ffe1ef] object-cover shadow-md"
            />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#ffe1ef] bg-[#161326] text-3xl font-extrabold text-[#ffe685] shadow-md">
              {getInitials(profile?.username || user?.username || 'AD')}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handlePhotoUpload(e)}
            className="sr-only"
            aria-label="Upload admin profile photo"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            aria-label="Change admin profile photo"
            className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#12101a] text-white shadow hover:bg-[#6e2961] cursor-pointer disabled:opacity-60"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2 className="mt-4 text-xl font-extrabold text-[#12101a]">
          {profile?.username || user?.username || 'Administrator'}
        </h2>
        <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Admin account
        </span>
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#5a4f61]">
          <Mail className="h-4 w-4 text-[#6e2961]" aria-hidden="true" />
          {user?.email}
        </p>
        {isUploading && <p className="mt-2 text-xs text-[#6e2961]">Uploading photo…</p>}
      </Card>

      <Card className="space-y-4">
        <NoticeBanner tone="info" title="Endpoint mapping note">
          The iOS `Admin.swift` file references `get_admin_profile.php` and `update_admin_profile_image.php`, which do not exist on the PHP server. This page uses the existing `getprofile.php` and `updateprofile.php` endpoints with your signed-in admin email (no hardcoded email).
        </NoticeBanner>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => setLogoutOpen(true)}
          leftIcon={<LogOut className="h-4 w-4" />}
        >
          Log Out
        </Button>
      </Card>

      <ConfirmDialog
        open={logoutOpen}
        title="Log out of Smart Salon?"
        description="You will need to log in again to access the admin account."
        confirmLabel="Log Out"
        cancelLabel="Cancel"
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />
    </div>
  );
}
