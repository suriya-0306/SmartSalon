import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, Eye, EyeOff, Lock, Mail, Phone, User, X } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button } from '../../components/ui/Button';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { authService } from '../../services/authService';
import { extractApiError } from '../../services/apiClient';
import { useToast } from '../../store/ToastContext';
import { isValidEmail, validatePasswordRules } from '../../utils/validation';
import type { UserRole } from '../../types';

export function SignUpPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [role, setRole] = useState<'' | UserRole>('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const rules = validatePasswordRules(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (role !== 'customer' && role !== 'admin') {
      setFormError('Please select a role.');
      return;
    }
    if (!username.trim() || !email.trim() || !phone.trim() || !password) {
      setFormError('Please complete all fields and select a role.');
      return;
    }
    if (!isValidEmail(email)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (!rules.isValid) {
      setFormError(
        'Password must be at least 8 characters and include an uppercase letter, a number, and a special character, with no spaces.'
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.signup({
        role,
        username,
        email,
        phone,
        password,
      });
      showToast(res.message || 'Signup successful! Please log in.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      setFormError(extractApiError(err, 'Signup failed. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const ruleItems = [
    { label: '8+ characters', met: rules.minLength },
    { label: 'Uppercase letter', met: rules.hasUppercase },
    { label: 'Number', met: rules.hasNumber },
    { label: 'Special character', met: rules.hasSpecial },
    { label: 'No spaces', met: rules.noSpaces },
  ];

  return (
    <AuthLayout
      title="Create an Account"
      subtitle="Join Smart Salon using the same database as the iOS app."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {formError && <NoticeBanner tone="error">{formError}</NoticeBanner>}

        <div>
          <label htmlFor="signup-role" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            Role
          </label>
          <div className="relative">
            <select
              id="signup-role"
              value={role}
              onChange={(e) => setRole(e.target.value as '' | UserRole)}
              className="w-full appearance-none rounded-full border border-[#e6cad8] bg-white px-5 py-3 pr-11 text-sm font-medium text-[#12101a] focus:border-[#6e2961] focus:outline-none"
            >
              <option value="">Role</option>
              <option value="customer">Customer</option>
              <option value="admin">Admin</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e2961]" aria-hidden="true" />
          </div>
          {role === 'admin' && (
            <p className="mt-1.5 pl-3 text-[11px] font-medium text-amber-800">
              Note: the existing PHP API accepts self-selected admin signups without an invite gate.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-username" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            User Name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
            <input
              id="signup-username"
              type="text"
              autoComplete="name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="User Name"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-3 pl-11 pr-5 text-sm text-[#12101a] placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            E-Mail
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-Mail"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-3 pl-11 pr-5 text-sm text-[#12101a] placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-phone" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            Phone
          </label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
            <input
              id="signup-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-3 pl-11 pr-5 text-sm text-[#12101a] placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-password" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#5a4f61]">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#75667c]" aria-hidden="true" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-full border border-[#e6cad8] bg-white py-3 pl-11 pr-12 text-sm text-[#12101a] placeholder:text-[#9c8ea3] focus:border-[#6e2961] focus:outline-none"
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

          <ul className="mt-2.5 grid grid-cols-2 gap-x-2 gap-y-1 pl-2" aria-label="Password requirements">
            {ruleItems.map((item) => (
              <li
                key={item.label}
                className={`flex items-center gap-1.5 text-[11px] font-medium ${
                  password.length === 0
                    ? 'text-[#75667c]'
                    : item.met
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                }`}
              >
                {item.met ? <Check className="h-3 w-3 shrink-0" /> : <X className="h-3 w-3 shrink-0" />}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <Button type="submit" variant="primary" size="lg" fullWidth loading={isLoading} className="!mt-5">
          Join Now
        </Button>

        <div className="flex items-center gap-3 py-1 text-xs text-[#75667c]">
          <span className="h-px flex-1 bg-[#e6cad8]" />
          <span>or</span>
          <span className="h-px flex-1 bg-[#e6cad8]" />
        </div>

        <p className="text-center text-sm text-[#5a4f61]">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#2563eb] hover:underline">
            Log In
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
