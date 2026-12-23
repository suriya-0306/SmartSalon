import http from 'k6/http';
import { check, sleep } from 'k6';

const WEB_BASE_URL = __ENV.WEB_BASE_URL || 'http://127.0.0.1:5173';
const API_BASE_URL = __ENV.API_BASE_URL || 'http://localhost/smartsalon_api';

export const options = {
  stages: [
    { duration: '10s', target: 3 },
    { duration: '20s', target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'],
    http_req_failed: ['rate<0.05'],
  },
};

export default function () {
  const webRes = http.get(`${WEB_BASE_URL}/login`);
  check(webRes, { 'web login page 200': (r) => r.status === 200 });

  const apiRes = http.get(`${API_BASE_URL}/get_appointments.php`);
  check(apiRes, { 'api get_appointments 200': (r) => r.status === 200 });

  sleep(1);
}
