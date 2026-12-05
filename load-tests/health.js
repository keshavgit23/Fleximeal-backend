
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from './config.js';

export const options = {
    vus: 1,
    duration: '15s',
};

export default function () {
    const response = http.get(`${BASE_URL}/health`);

    check(response, {
        'status is 200': (r) => r.status === 200,
        'backend is running': (r) =>
            r.json('success') === true,
        'response time below 1 second': (r) =>
            r.timings.duration < 1000,
    });

    sleep(1);
}
