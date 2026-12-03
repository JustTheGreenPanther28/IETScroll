import http from 'k6/http';
import { check, sleep, fail } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'https://student-community-platform-ietscroll.onrender.com').replace(/\/$/, '');

export const options = {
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

const endpoints = [
  { name: 'lost_items_list', path: '/api/v1/lost-item?page=0&size=10' },
  { name: 'found_items_list', path: '/api/v1/found-item?page=0&size=10' },
  { name: 'public_teams_list', path: '/api/v1/team?page=0&size=10' },
  { name: 'current_user_profile', path: '/api/v1/user' },
  { name: 'user_activity_history', path: '/api/v1/user/activities' },
];

export function setup() {
  const email = __ENV.LOAD_TEST_EMAIL;
  const password = __ENV.LOAD_TEST_PASSWORD;

  if (!email || !password) {
    fail('Missing LOAD_TEST_EMAIL or LOAD_TEST_PASSWORD GitHub Actions secrets. Add both before running this authenticated API test.');
  }

  const login = http.post(
    `${BASE_URL}/login`,
    JSON.stringify({ email, password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'login_setup' }, timeout: '30s' }
  );

  const tokenHeader = login.headers.Authorization || login.headers.authorization || '';
  if (login.status < 200 || login.status >= 300 || !tokenHeader) {
    fail(`Test account login failed (HTTP ${login.status}) or Authorization token header was missing. Check the test account and login response.`);
  }

  const token = tokenHeader.startsWith('Bearer ') ? tokenHeader : `Bearer ${tokenHeader}`;
  return { token };
}

export default function (data) {
  for (const endpoint of endpoints) {
    const response = http.get(`${BASE_URL}${endpoint.path}`, {
      headers: { Authorization: data.token, Accept: 'application/json' },
      tags: { endpoint: endpoint.name },
      timeout: '30s',
    });

    check(response, {
      [`${endpoint.name}: HTTP 2xx`]: (r) => r.status >= 200 && r.status < 300,
    });
  }

  // Pace each simulated student's full read-only browsing cycle.
  sleep(30);
}

export function handleSummary(data) {
  return {
    'k6-summary.json': JSON.stringify(data, null, 2),
  };
}
