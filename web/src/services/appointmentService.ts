import type {
  AdminAppointment,
  AdminAppointmentsResponse,
  ApiBaseResponse,
  CustomerAppointmentsResponse,
  CustomerBooking,
  PostAppointmentPayload,
  PostAppointmentResponse,
} from '../types';
import { ApiError, apiClient, ensureJsonObject, toFormUrlEncoded } from './apiClient';

export const appointmentService = {
  async getCustomerAppointments(email: string): Promise<CustomerBooking[]> {
    const { data } = await apiClient.get('/customer_appointment.php', {
      params: { email: email.trim() },
    });

    const parsed = ensureJsonObject<CustomerAppointmentsResponse>(data, 'customer_appointment.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Could not load your appointments.');
    }

    return Array.isArray(parsed.appointments) ? parsed.appointments : [];
  },

  async createAppointment(payload: PostAppointmentPayload): Promise<PostAppointmentResponse> {
    const { data } = await apiClient.post(
      '/post_appointments.php',
      {
        user_email: payload.user_email.trim(),
        service: payload.service,
        appointment_date: payload.appointment_date,
        appointment_time: payload.appointment_time,
        hairstyle_image: payload.hairstyle_image ?? '',
        address: payload.address,
        payment_option: payload.payment_option,
      },
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );

    const parsed = ensureJsonObject<PostAppointmentResponse>(data, 'post_appointments.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'The appointment could not be saved.');
    }

    return parsed;
  },

  async cancelAppointment(payload: {
    email: string;
    service: string;
    appointment_date: string;
    appointment_time: string;
  }): Promise<ApiBaseResponse> {
    const { data } = await apiClient.post(
      '/cancel_appointment.php',
      toFormUrlEncoded({
        email: payload.email.trim(),
        service: payload.service,
        appointment_date: payload.appointment_date,
        appointment_time: payload.appointment_time,
      }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );

    const parsed = ensureJsonObject<ApiBaseResponse>(data, 'cancel_appointment.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Could not cancel this appointment.');
    }

    return parsed;
  },

  async getAllAppointmentsAdmin(): Promise<AdminAppointment[]> {
    const { data } = await apiClient.get('/get_appointments.php');

    const parsed = ensureJsonObject<AdminAppointmentsResponse>(data, 'get_appointments.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Could not load salon appointments.');
    }

    return Array.isArray(parsed.appointments) ? parsed.appointments : [];
  },

  async updateAppointmentStatus(id: number | string, status: string): Promise<ApiBaseResponse> {
    const { data } = await apiClient.post(
      '/update_appointment_status.php',
      toFormUrlEncoded({
        id: String(id),
        status,
      }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }
    );

    const parsed = ensureJsonObject<ApiBaseResponse>(data, 'update_appointment_status.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Could not update appointment status.');
    }

    return parsed;
  },
};
