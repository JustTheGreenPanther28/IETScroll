import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'https://student-community-platform-ietscroll.onrender.com').replace(/\/$/, '');

export const options = {
  stages: [
    { duration: '1m', target: 10 },
    { duration: '1m', target: 25 },
    { duration: '2m', target: 50 },
    { duration: '2m', target: 100 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<5000'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'max'],
};

export default function () {
  const res = http.get(`${BASE_URL}/actuator/health`, {
    tags: { endpoint: 'actuator_health' },
    timeout: '20s',
  });

  check(res, {
    'health endpoint returns 200': (r) => r.status === 200,
    'health response has a body': (r) => !!r.body,
  });

  sleep(1);
}

export function handleSummary(data) {
  return {
    'k6-summary.json': JSON.stringify(data, null, 2),
  };
}
