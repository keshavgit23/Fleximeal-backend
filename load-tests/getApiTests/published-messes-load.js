
import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL } from '../config.js';

export const options = {
    vus: 5,
    duration: '30s',
};

export default function () {
    const response = http.get(
        `${BASE_URL}/api/v1/user/messes`,
        {
            headers: {
                Authorization: `Bearer ${__ENV.AUTH_TOKEN}`,
            },
        }
    );

    let body;

    try {
        body = response.json();
    } catch {
        body = null;
    }

    check(response, {
        'status is 200': (r) => r.status === 200,
        'success is true': () => body?.success === true,
        'data is an array': () => Array.isArray(body?.data),
        'messes have expected structure': () =>
            Array.isArray(body?.data) &&
            body.data.every((mess) =>
                typeof mess.profile_id === 'number' &&
                typeof mess.mess_name === 'string' &&
                Array.isArray(mess.plans)
            ),
    });

    sleep(1);
}
