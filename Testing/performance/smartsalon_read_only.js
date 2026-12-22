import http from 'k6/http';
import { check, sleep } from 'k6';

const base = (__ENV.SMARTSALON_API_BASE_URL || '').replace(/\/$/, '') + '/';
const email = __ENV.SMARTSALON_TEST_EMAIL || '';

if (!__ENV.SMARTSALON_API_BASE_URL || !email) {
  throw new Error('Set SMARTSALON_API_BASE_URL and SMARTSALON_TEST_EMAIL for an authorized staging account.');
}

export const options = {
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(50)', 'p(95)', 'p(99)'],
  stages: [
    { duration: '30s', target: 1 },
    { duration: '30s', target: 2 },
    { duration: '30s', target: 4 },
    { duration: '30s', target: 0 },
  ],
};

export default function () {
  const response = http.get(`${base}customer_appointment.php?email=${encodeURIComponent(email)}`, {
    headers: { Accept: 'application/json' },
    tags: { endpoint: 'customer_appointment_read_only' },
  });
  check(response, {
    'read-only appointment endpoint returns JSON': (r) => (r.headers['Content-Type'] || '').includes('application/json'),
    'read-only appointment endpoint returns HTTP success': (r) => r.status >= 200 && r.status < 300,
  });
  sleep(1);
}
