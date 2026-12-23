import type { ProfileResponse, UpdateProfilePhotoResponse, UserProfile } from '../types';
import { ApiError, apiClient, ensureJsonObject } from './apiClient';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // Matches live updateprofile.php limit (5 MB)

export const profileService = {
  async getProfile(email: string): Promise<UserProfile> {
    const { data } = await apiClient.get('/getprofile.php', {
      params: { email: email.trim() },
    });

    const parsed = ensureJsonObject<ProfileResponse>(data, 'getprofile.php');
    if (!parsed.status || !parsed.data) {
      throw new ApiError(parsed.message || 'Could not load profile details.');
    }

    return {
      username: parsed.data.username ?? '',
      email: parsed.data.email ?? email.trim(),
      phone: parsed.data.phone ?? '',
      profile_image: parsed.data.profile_image ?? null,
    };
  },

  async uploadProfileImage(email: string, file: File): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      throw new ApiError('Please select a JPG, PNG, or WEBP image.');
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      throw new ApiError('Image must be smaller than 5 MB.');
    }

    const formData = new FormData();
    formData.append('email', email.trim());
    formData.append('profile_image', file);

    const { data } = await apiClient.post('/updateprofile.php', formData, {
      timeout: 35000,
    });

    const parsed = ensureJsonObject<UpdateProfilePhotoResponse>(data, 'updateprofile.php');
    if (!parsed.status || !parsed.image_url) {
      throw new ApiError(parsed.message || 'Could not upload profile photo.');
    }

    return parsed.image_url;
  },
};
