
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from './config.js';

export const options = {
    vus: 5,
    duration: '30s',
};

export default function () {
    const response = http.get(`${BASE_URL}/health/db`);

    check(response, {
        'status is 200': (r) => r.status === 200,
        'database connected': (r) =>
            r.json('success') === true,
    });

    sleep(1);
}
