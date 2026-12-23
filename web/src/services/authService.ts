import type { ApiBaseResponse, AuthUser, LoginResponse, SignupResponse, UserRole } from '../types';
import { ApiError, apiClient, ensureJsonObject, toFormUrlEncoded } from './apiClient';

export const authService = {
  async login(email: string, password: string, role: UserRole): Promise<AuthUser> {
    const cleanEmail = email.trim();
    const { data } = await apiClient.post(
      '/login.php',
      toFormUrlEncoded({
        email: cleanEmail,
        password,
        role: role.toLowerCase(),
      }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );

    const parsed = ensureJsonObject<LoginResponse>(data, 'login.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Login failed. Check your credentials and role.');
    }

    const returnedRole = (parsed.role || role).toLowerCase();
    if (returnedRole !== 'customer' && returnedRole !== 'admin') {
      throw new ApiError('The server returned an unrecognized user role.');
    }

    const numericId =
      typeof parsed.user_id === 'number'
        ? parsed.user_id
        : Number.parseInt(String(parsed.user_id ?? '0'), 10) || 0;

    return {
      userId: numericId,
      username: parsed.username?.trim() || 'Guest',
      email: cleanEmail,
      role: returnedRole,
    };
  },

  async signup(payload: {
    role: UserRole;
    username: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<SignupResponse> {
    const { data } = await apiClient.post(
      '/signup.php',
      toFormUrlEncoded({
        role: payload.role.toLowerCase(),
        username: payload.username.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        password: payload.password,
      }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );

    const parsed = ensureJsonObject<SignupResponse>(data, 'signup.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Signup failed. Please try again.');
    }

    return parsed;
  },

  async requestPasswordOtp(email: string): Promise<ApiBaseResponse> {
    const { data } = await apiClient.post(
      '/resetpassword.php',
      toFormUrlEncoded({ email: email.trim().toLowerCase() }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 35000,
      }
    );

    const parsed = ensureJsonObject<ApiBaseResponse>(data, 'resetpassword.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Could not send the OTP.');
    }

    return parsed;
  },

  async resetPasswordWithOtp(email: string, otp: string, newPassword: string): Promise<ApiBaseResponse> {
    const { data } = await apiClient.post(
      '/newpassword.php',
      toFormUrlEncoded({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        new_password: newPassword,
      }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );

    const parsed = ensureJsonObject<ApiBaseResponse>(data, 'newpassword.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Password reset failed.');
    }

    return parsed;
  },

  async deleteAccount(email: string): Promise<ApiBaseResponse> {
    const { data } = await apiClient.post(
      '/deleteaccount.php',
      toFormUrlEncoded({ email: email.trim().toLowerCase() }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );

    const parsed = ensureJsonObject<ApiBaseResponse>(data, 'deleteaccount.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Could not delete account.');
    }

    return parsed;
  },
};
