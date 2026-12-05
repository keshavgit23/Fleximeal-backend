
import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config.js';

export const options = {
    vus: 1,
    iterations: 1,
};

export default function () {
    const token = __ENV.AUTH_TOKEN;

    if (!token) {
        console.error('AUTH_TOKEN is missing');
        return;
    }

    const response = http.get(
        `${BASE_URL}/api/v1/user/messes`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    console.log(`HTTP status: ${response.status}`);
    console.log(`Response body: ${response.body}`);

    check(response, {
        'status is 200': (r) => r.status === 200,
    });
}
