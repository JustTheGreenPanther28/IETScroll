import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'https://student-community-platform-ietscroll.onrender.com').replace(/\/$/, '');

export const options = {
  // Gradual ramp to 2,000 VUs. Each VU waits 5 seconds between health checks
  // to keep request rate controlled rather than generating a tight request loop.
  stages: [
    { duration: '1m', target: 100 },
    { duration: '1m', target: 250 },
    { duration: '1m', target: 500 },
    { duration: '2m', target: 1000 },
    { duration: '2m', target: 1500 },
    { duration: '2m', target: 2000 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    // Abort the test if the service shows sustained distress.
    http_req_failed: [{
      threshold: 'rate<0.05',
      abortOnFail: true,
      delayAbortEval: '30s',
    }],
    http_req_duration: [{
      threshold: 'p(95)<5000',
      abortOnFail: true,
      delayAbortEval: '30s',
    }],
  },
  discardResponseBodies: true,
  gracefulRampDown: '30s',
  gracefulStop: '30s',
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'max'],
};

export default function () {
  const res = http.get(`${BASE_URL}/actuator/health`, {
    tags: { endpoint: 'actuator_health' },
    timeout: '20s',
  });

  check(res, {
    'health endpoint returns 200': (r) => r.status === 200,
  });

  sleep(5);
}

export function handleSummary(data) {
  return {
    'k6-summary.json': JSON.stringify(data, null, 2),
  };
}
