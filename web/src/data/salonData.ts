import type { HairstyleSlide, SalonServiceItem } from '../types';

/**
 * Local salon catalog confirmed directly from iOS source:
 * - MySalon.swift (name, rating, status, address, services, prices, images)
 * - Admin.swift (priceFor fallback including legacy "Coloring" -> 1200)
 * - TimeBooking.swift (standard timeSlots)
 * - BookingCheckout.swift (discount = min(30, max(0, amount)))
 *
 * NOTE: The PHP backend does NOT serve salon details, services, prices,
 * or live slot availability. These values are explicitly labeled as local
 * catalog data in the UI.
 */
export const SALON_INFO = {
  name: 'Suriya Salon',
  rating: '4.8',
  status: 'Open Now',
  address: 'No:209, Chennai–Bangalore Highway, Thandalam',
  images: [
    '/assets/salon/salon-1.jpg',
    '/assets/salon/salon-2.jpg',
    '/assets/salon/salon-3.jpg',
  ],
  discountAmount: 30,
} as const;

export const SALON_SERVICES: SalonServiceItem[] = [
  { name: 'Haircut', price: 300, category: 'Hair' },
  { name: 'Beard Trim', price: 150, category: 'Grooming' },
  { name: 'Shave', price: 100, category: 'Grooming' },
  { name: 'Hair Coloring', price: 1200, category: 'Hair' },
  { name: 'Hair Wash', price: 200, category: 'Hair' },
  { name: 'Hair Spa', price: 800, category: 'Hair' },
  { name: 'Head Massage', price: 400, category: 'Skin & Care' },
  { name: 'Facial', price: 600, category: 'Skin & Care' },
  { name: 'Manicure', price: 500, category: 'Skin & Care' },
  { name: 'Pedicure', price: 600, category: 'Skin & Care' },
  { name: 'Hair Styling', price: 350, category: 'Hair' },
  { name: 'Bridal Makeup', price: 5000, category: 'Special' },
];

const SERVICE_PRICE_MAP: Record<string, number> = {
  Haircut: 300,
  'Beard Trim': 150,
  Shave: 100,
  'Hair Coloring': 1200,
  Coloring: 1200, // legacy service name seen in Admin.swift & DB records
  'Hair Wash': 200,
  'Hair Spa': 800,
  'Head Massage': 400,
  Facial: 600,
  Manicure: 500,
  Pedicure: 600,
  'Hair Styling': 350,
  'Bridal Makeup': 5000,
};

export function getServicePrice(service: string): number {
  return SERVICE_PRICE_MAP[service] ?? 0;
}

export function calculateDiscount(amount: number): number {
  return Math.min(SALON_INFO.discountAmount, Math.max(0, amount));
}

/**
 * Standard time slots from TimeBooking.swift (05:00 PM intentionally absent in iOS).
 */
export const STANDARD_TIME_SLOTS: Array<{ label: string; value: string }> = [
  { label: '09:00 AM', value: '09:00:00' },
  { label: '10:00 AM', value: '10:00:00' },
  { label: '11:00 AM', value: '11:00:00' },
  { label: '12:00 PM', value: '12:00:00' },
  { label: '01:00 PM', value: '13:00:00' },
  { label: '02:00 PM', value: '14:00:00' },
  { label: '03:00 PM', value: '15:00:00' },
  { label: '04:00 PM', value: '16:00:00' },
  { label: '06:00 PM', value: '18:00:00' },
];

export const PAYMENT_OPTIONS = [
  {
    id: 'Cash on Delivery',
    label: 'Cash on Delivery (Pay at Salon)',
    description: 'Confirm your appointment now and pay directly at Suriya Salon after your service.',
    supported: true,
  },
  {
    id: 'UPI',
    label: 'UPI',
    description: 'Pay securely via Razorpay UPI checkout (GPay, PhonePe, Paytm, BHIM). Verified on the server before confirmation.',
    supported: true,
  },
  {
    id: 'Debit / Credit Card',
    label: 'Debit / Credit Card',
    description: 'Pay securely with Visa, Mastercard, or RuPay via Razorpay checkout. Verified on the server before confirmation.',
    supported: true,
  },
] as const;

/**
 * 11 Hairstyle Inspiration slides copied from HomePage.swift.
 */
export const HAIRSTYLE_SLIDES: HairstyleSlide[] = [
  {
    image: '/assets/hero/actor-hair-1.png',
    title: 'Textured quiff',
    subtitle: 'Volume on top · tapered sides',
  },
  {
    image: '/assets/hero/actor-hair-2.png',
    title: 'Curly wolf cut',
    subtitle: 'Natural curls · longer back',
  },
  {
    image: '/assets/hero/actor-hair-3.png',
    title: 'Curly fringe',
    subtitle: 'Soft curls · relaxed finish',
  },
  {
    image: '/assets/hero/actor-hair-4.png',
    title: 'Long wavy mullet',
    subtitle: 'Long layers · wavy texture',
  },
  {
    image: '/assets/hero/actor-hair-5.png',
    title: 'Classic short crop',
    subtitle: 'Short sides · neat texture',
  },
  {
    image: '/assets/hero/actor-hair-6.png',
    title: 'Silver swept-back',
    subtitle: 'Brushed back · refined finish',
  },
  {
    image: '/assets/hero/actor-hair-7.png',
    title: 'Voluminous side sweep',
    subtitle: 'Full top · soft side part',
  },
  {
    image: '/assets/hero/actor-hair-8.png',
    title: 'Classic brushed-back',
    subtitle: 'Natural volume · timeless shape',
  },
  {
    image: '/assets/hero/actor-hair-9.png',
    title: 'Silver crew cut',
    subtitle: 'Close-cropped · sharp finish',
  },
  {
    image: '/assets/hero/actor-hair-10.png',
    title: 'Long textured layers',
    subtitle: 'Side-swept fringe · added volume',
  },
  {
    image: '/assets/hero/actor-hair-11.png',
    title: 'Modern textured quiff',
    subtitle: 'Lifted volume · clean tapered sides',
  },
];
