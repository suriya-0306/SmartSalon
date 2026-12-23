import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui/Button';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { useAuth } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import { extractApiError } from '../../services/apiClient';
import { isValidEmail } from '../../utils/validation';
import type { UserRole } from '../../types';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState<'' | UserRole>('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<{ role?: string; email?: string; password?: string; form?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};

    if (role !== 'customer' && role !== 'admin') {
      nextErrors.role = 'Please select a role.';
    }
    if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      const authenticated = await login(email, password, role as UserRole);
      showToast(`Welcome back, ${authenticated.username}!`, 'success');
      navigate(authenticated.role === 'admin' ? '/admin/dashboard' : '/customer/home', { replace: true });
    } catch (err) {
      setErrors({ form: extractApiError(err, 'Login failed. Please check your credentials.') });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in with your Smart Salon account to continue."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errors.form && (
          <NoticeBanner tone="error">{errors.form}</NoticeBanner>
        )}

        <div>
          <label htmlFor="login-role" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            Role
          </label>
          <div className="relative">
            <select
              id="login-role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value as '' | UserRole);
                setErrors((prev) => ({ ...prev, role: undefined, form: undefined }));
              }}
              className="w-full appearance-none rounded-full border border-[#e6cad8] bg-white px-5 py-3.5 pr-11 text-sm font-medium text-[#12101a] shadow-xs transition focus:border-[#6e2961] focus:outline-none"
              aria-invalid={Boolean(errors.role)}
            >
              <option value="">Select Role</option>
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e2961]"
              aria-hidden="true"
            />
          </div>
          {errors.role && <p className="mt-1.5 pl-4 text-xs font-medium text-rose-600">{errors.role}</p>}
        </div>

        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            E-Mail
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
              }}
              placeholder="E-Mail"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-3.5 pl-11 pr-5 text-sm text-[#12101a] placeholder:text-[#9c8ea3] shadow-xs transition focus:border-[#6e2961] focus:outline-none"
              aria-invalid={Boolean(errors.email)}
            />
          </div>
          {errors.email && <p className="mt-1.5 pl-4 text-xs font-medium text-rose-600">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
              }}
              placeholder="Password"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-3.5 pl-11 pr-12 text-sm text-[#12101a] placeholder:text-[#9c8ea3] shadow-xs transition focus:border-[#6e2961] focus:outline-none"
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#75667c] hover:text-[#12101a] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1.5 pl-4 text-xs font-medium text-rose-600">{errors.password}</p>}
        </div>

        <div className="flex justify-end">
          <Link
            to="/reset-password"
            className="text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8] hover:underline"
          >
            Reset Password?
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading}>
          Log In
        </Button>

        <p className="pt-2 text-center text-sm text-[#5a4f61]">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-bold text-[#6e2961] hover:underline">
            Sign Up
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
