export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  userId: number;
  username: string;
  email: string;
  role: UserRole;
}

export interface ApiBaseResponse {
  status: boolean;
  message?: string;
}

export interface LoginResponse extends ApiBaseResponse {
  user_id?: number | string;
  username?: string;
  role?: string;
}

export interface SignupResponse extends ApiBaseResponse {
  user_id?: number;
}

export interface UserProfile {
  username: string;
  email: string;
  phone: string;
  profile_image: string | null;
}

export interface ProfileResponse extends ApiBaseResponse {
  data?: UserProfile;
}

export interface UpdateProfilePhotoResponse extends ApiBaseResponse {
  image_url?: string;
}

export interface CustomerBooking {
  service: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
}

export interface CustomerAppointmentsResponse extends ApiBaseResponse {
  appointments?: CustomerBooking[];
}

export interface PostAppointmentPayload {
  user_email: string;
  service: string;
  appointment_date: string;
  appointment_time: string;
  hairstyle_image?: string;
  address: string;
  payment_option: string;
}

export interface PostAppointmentResponse extends ApiBaseResponse {
  appointment_id?: number;
}

export interface AdminAppointment {
  id: number | string;
  user_email: string;
  customer_name: string | null;
  service: string;
  appointment_date: string;
  appointment_time: string;
  hairstyle_image: string | null;
  address: string | null;
  status: string;
  payment_option: string | null;
}

export interface AdminAppointmentsResponse extends ApiBaseResponse {
  appointments?: AdminAppointment[];
}

export interface SalonServiceItem {
  name: string;
  price: number;
  category: 'Hair' | 'Grooming' | 'Skin & Care' | 'Special';
}

export interface HairstyleSlide {
  image: string;
  title: string;
  subtitle: string;
}

export type FaceShape = 'Diamond' | 'Heart' | 'Oval' | 'Round' | 'Square';

export interface HairstyleOption {
  key: string;
  name: string;
  image: string;
  faceShape: FaceShape;
}
