import { ApiError, apiClient, ensureJsonObject } from './apiClient';

export interface CreateRazorpayOrderPayload {
  user_email: string;
  service: string;
  appointment_date: string;
  appointment_time: string;
  hairstyle_image?: string;
  address: string;
  payment_option: 'UPI' | 'Debit / Credit Card';
}

export interface RazorpayOrderResponse {
  status: boolean;
  message?: string;
  code?: string;
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  service: string;
}

export interface RazorpayVerifyResponse {
  status: boolean;
  already_verified?: boolean;
  message: string;
  appointment_id?: number;
  payment_id?: string;
}

export interface VerifyRazorpayPaymentPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  user_email: string;
}

export interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
  };
  method?: {
    upi?: boolean;
    card?: boolean;
    netbanking?: boolean;
    wallet?: boolean;
    emi?: boolean;
    paylater?: boolean;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessPayload) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayCheckoutInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new ApiError('Razorpay checkout requires a browser environment.'));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          scriptPromise = null;
          reject(new ApiError('Could not load Razorpay Checkout. Check your internet connection.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new ApiError('Could not load Razorpay Checkout. Check your internet connection.'));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export const paymentService = {
  async createOrder(payload: CreateRazorpayOrderPayload): Promise<RazorpayOrderResponse> {
    const { data } = await apiClient.post('/create_razorpay_order.php', payload, {
      headers: { 'Content-Type': 'application/json' },
    });

    const parsed = ensureJsonObject<RazorpayOrderResponse>(data, 'create_razorpay_order.php');
    if (!parsed.status || !parsed.order_id || !parsed.key_id) {
      throw new ApiError(parsed.message || 'Could not initialize online payment order.');
    }

    return parsed;
  },

  async verifyAndBook(payload: VerifyRazorpayPaymentPayload): Promise<RazorpayVerifyResponse> {
    const { data } = await apiClient.post('/verify_razorpay_payment.php', payload, {
      headers: { 'Content-Type': 'application/json' },
    });

    const parsed = ensureJsonObject<RazorpayVerifyResponse>(data, 'verify_razorpay_payment.php');
    if (!parsed.status) {
      throw new ApiError(parsed.message || 'Payment verification failed.');
    }

    return parsed;
  },

  async recordFailure(payload: {
    razorpay_order_id: string;
    user_email: string;
    status: 'cancelled' | 'failed';
    reason?: string;
  }): Promise<void> {
    try {
      await apiClient.post('/record_razorpay_failure.php', payload, {
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      // Non-blocking audit call; do not mask the primary UI message.
    }
  },
};
