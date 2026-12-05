
const http = require('node:http');
const { spawn } = require('node:child_process');

const PORT = 8787;
const K6 = 'C:\\Program Files\\k6\\k6.exe';
const TEST = 'load-tests/getApiTests/published-messes-load.js';

const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204).end();
        return;
    }

    if (req.method !== 'POST' || req.url !== '/token') {
        res.writeHead(404).end();
        return;
    }

    let body = '';

    req.on('data', chunk => {
        body += chunk;

        if (body.length > 10000) {
            res.writeHead(413).end('Request too large');
            req.destroy();
        }
    });

    req.on('end', () => {
        const token = body.trim();

        if (token.split('.').length !== 3) {
            res.writeHead(400).end('Invalid JWT format');
            return;
        }

        res.writeHead(200, {
            'Content-Type': 'text/plain'
        });
        res.end('Token received. Starting k6.');

        console.log('Fresh token received. Starting k6...');

        server.close();

        const test = spawn(K6, ['run', TEST], {
            cwd: process.cwd(),
            env: {
                ...process.env,
                AUTH_TOKEN: token
            },
            stdio: 'inherit'
        });

        test.on('error', error => {
            console.error('Could not start k6:', error.message);
        });

        test.on('close', code => {
            console.log(`k6 finished with exit code ${code}`);
        });
    });
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`Waiting for browser token at http://127.0.0.1:${PORT}`);
    console.log('Keep this terminal open.');
});
