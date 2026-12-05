# FlexiMeal Backend â€“ Load Testing Report

**Date:** 5 December 2026
**Testing tool:** Grafana k6 v2.4.0
**Backend:** Express.js deployed on Render
**Database:** PostgreSQL on Neon
**Environment:** Production (small-scale testing)

---

## 1. Objective

Evaluate the basic responsiveness and reliability of the FlexiMeal backend through controlled load testing.

The testing focused on:

- Backend availability.
- Database connectivity.
- API response time.
- HTTP failure rate.
- Response structure validation.
- Basic concurrent request handling.

The objective was to establish an initial performance baseline before the planned college soft launch.

## 2. Testing Environment

| Component | Configuration |
|---|---|
| Backend framework | Express.js 5 |
| Database | PostgreSQL (Neon) |
| Deployment | Render |
| Load testing tool | k6 v2.4.0 |
| Test operating system | Windows 11 |
| Local k6 executable | `C:\Program Files\k6\k6.exe` |
| Backend URL | `https://fleximeal-backend.onrender.com` |
| Health endpoint | `/health` |
| Database health endpoint | `/health/db` |
| Application endpoint | `/api/v1/user/messes` |

## 3. Test Results

### Test 1: Backend Health Check

**Endpoint:** `GET /health`

**Configuration:**
- Virtual users: 1
- Duration: 15 seconds

| Metric | Result |
|---|---:|
| Requests | 1 |
| Average response time | 12.93 seconds |
| HTTP failures | 0% |
| Checks passed | 2/3 |

**Observation:**

The first request experienced a long response time, potentially due to a cold start on Render. A subsequent warm run produced significantly better results.

Warm-run results:

| Metric | Result |
|---|---:|
| Requests | 11 |
| Average | 357.96 ms |
| Median | 385.20 ms |
| P90 | 400.87 ms |
| P95 | 401.55 ms |
| HTTP failures | 0% |
| Checks passed | 33/33 |

### Test 2: Database Health Check

**Endpoint:** `GET /health/db`

**Configuration:**
- Virtual users: 1
- Duration: 15 seconds

The endpoint executes a simple PostgreSQL query using `SELECT NOW()`.

| Metric | Result |
|---|---:|
| Requests | 11 |
| Average | 381.82 ms |
| Minimum | 294.81 ms |
| Median | 313.35 ms |
| Maximum | 932.52 ms |
| P90 | 411.51 ms |
| P95 | 672.01 ms |
| HTTP failures | 0% |
| Checks passed | 33/33 |

**Observation:**

The backend successfully established database connectivity and executed the health query.

This test does not establish the performance or capacity of complex application queries.

### Test 3: Backend Health Under Concurrency

**Endpoint:** `GET /health`

**Configuration:**
- Virtual users: 5
- Duration: 30 seconds

| Metric | Result |
|---|---:|
| Requests | 115 |
| Throughput | 3.71 req/s |
| Average response time | 318.94 ms |
| Median | 287.27 ms |
| P90 | 345.16 ms |
| P95 | 534.41 ms |
| Maximum | 851.04 ms |
| HTTP failures | 0% |
| Checks passed | 230/230 |

**Observation:**

The health endpoint successfully handled the small concurrent workload.

This test only exercised the backend health route and did not involve database-intensive application operations.

### Test 4: Database Health Under Concurrency

**Endpoint:** `GET /health/db`

**Configuration:**
- Virtual users: 5
- Duration: 30 seconds

| Metric | Result |
|---|---:|
| Requests | 114 |
| Throughput | 3.66 req/s |
| Average response time | 332.33 ms |
| Median | 298.50 ms |
| P90 | 381.15 ms |
| P95 | 487.73 ms |
| Maximum | 1.01 seconds |
| HTTP failures | 0% |
| Checks passed | 228/228 |

**Observation:**

The database health endpoint successfully handled five scripted virtual users.

The test validates basic concurrent database connectivity, not complex SQL performance or database transaction capacity.

---

## 4. Application-Level API Testing

### Target endpoint

`GET /api/v1/user/messes`

This is an authenticated application endpoint that retrieves published mess profiles and their associated plans.

### Backend operations

The endpoint performs:

1. Clerk JWT authentication.
2. Retrieval of published mess profiles from `mess_profiles`.
3. Retrieval of active plans from `mess_plans`.
4. Retrieval of associated meal types from `mess_plan_meals`.
5. JSON aggregation of nested plan information.
6. Serialization of the response.

Unlike the health endpoints, this test exercises actual application and database logic.

### Test 5: Single Authenticated Request

**Configuration:**
- Virtual users: 1
- Iterations: 1

| Metric | Result |
|---|---:|
| Requests | 1 |
| HTTP status | 200 |
| Response time | 988.36 ms |
| HTTP failures | 0% |
| Checks passed | 1/1 |

**Observation:**

The API successfully authenticated the request and returned published mess information.

The response contained five published mess profiles with nested plan information.

This confirmed that the authentication middleware, controller, service, database query, and response serialization were working together.

---

## 5. Authentication Issue During Initial Concurrent Testing

An initial five-VU test produced the following results:

| Metric | Result |
|---|---:|
| Requests | 102 |
| Successful requests | 45 |
| Failed requests | 57 |
| HTTP failure rate | 55.88% |
| Average response time | 451.57 ms |

The backend logs revealed:

`JWT is expired`

The Clerk token had a lifetime of approximately 60 seconds. It expired while the 30-second test was running.

**Root cause:** The same short-lived JWT was reused across multiple virtual users and requests.

The failure was caused by test authentication setup, not demonstrated infrastructure overload.

### Resolution

A Node.js helper was implemented:

`load-tests/run-authenticated-test.cjs`

The helper:

- Starts a temporary local HTTP server.
- Receives a token from the signed-in browser.
- Passes the token to k6 through the child process environment.
- Starts the selected k6 test automatically.

The browser obtains a fresh Clerk token using:

`window.Clerk.session.getToken({ skipCache: true })`

This avoids manually copying tokens and reduces the delay between token generation and test execution.

No changes were required to the backend authentication middleware.

---

## 6. Test 6: Authenticated API Under Concurrency

**Endpoint:** `GET /api/v1/user/messes`

**Configuration:**
- Virtual users: 5
- Duration: 30 seconds
- Authentication: Fresh Clerk JWT
- Request type: GET
- Database operations: Read-only

### Results

| Metric | Result |
|---|---:|
| Virtual users (maximum) | 5 |
| Total requests | 99 |
| Throughput | 3.17 req/s |
| Average response time | 509.91 ms |
| Minimum | 284.69 ms |
| Median | 501.12 ms |
| Maximum | 952.93 ms |
| P90 | 750.23 ms |
| P95 | 767.80 ms |
| HTTP failures | 0% |
| Checks passed | 396/396 |
| Checks failed | 0 |

### Response Validation

Four checks were executed for every request:

1. HTTP status is 200.
2. Response field `success` is true.
3. Response field `data` is an array.
4. Every mess has the expected `profile_id`, `mess_name`, and `plans` structure.

**Result:** All 396 checks passed.

### Interpretation

The endpoint successfully handled the five-VU scripted workload for 30 seconds.

The P95 response time was approximately 768 ms, meaning approximately 95% of measured requests completed within that time.

No HTTP failures or response-structure validation failures occurred during this run.

The observed throughput of 3.17 requests per second reflects the test configuration, including the one-second sleep between iterations. It is not the maximum throughput or user capacity of the backend.

---

## 7. Consolidated Results

| Test | VUs | Requests | Average latency | HTTP failures |
|---|---:|---:|---:|---:|
| Health â€“ warm run | 1 | 11 | 357.96 ms | 0% |
| Database health | 1 | 11 | 381.82 ms | 0% |
| Health under concurrency | 5 | 115 | 318.94 ms | 0% |
| Database health under concurrency | 5 | 114 | 332.33 ms | 0% |
| Published messes â€“ single request | 1 | 1 | 988.36 ms | 0% |
| Published messes â€“ concurrency | 5 | 99 | 509.91 ms | 0% |

*The initial authenticated concurrent run with 55.88% failures is excluded from performance comparison because it was affected by token expiration.*

## 8. Key Findings

1. Backend availability checks completed successfully after the initial slow warm-up request.
2. PostgreSQL connectivity was verified through the database health endpoint.
3. The authenticated published-messes endpoint successfully returned real application data.
4. The five-VU application test completed with a 0% HTTP failure rate.
5. All response validation checks passed during the final application-level test.
6. The initial authentication failures were traced to JWT expiration and resolved through automated fresh-token retrieval.

## 9. Limitations

These results represent an initial baseline, not a production capacity certification.

The tests did not establish:

- Maximum concurrent user capacity.
- Maximum sustainable requests per second.
- Performance under hundreds of users.
- Database connection pool saturation limits.
- Complex transaction performance.
- Booking and payment transaction reliability.
- Long-duration stability.
- Behaviour under sudden traffic spikes.

The five virtual users represent scripted concurrent clients, not five complete real-world user sessions.

## 10. Recommended Next Steps

1. Inspect the execution plan of the published-messes SQL query using `EXPLAIN (ANALYZE, BUFFERS)`.
2. Review PostgreSQL indexes and query execution time.
3. Test other read-heavy application endpoints.
4. Examine connection-pool behaviour.
5. Develop safe tests for booking-related logic using an isolated staging environment.
6. Gradually increase load only after reviewing the current results and monitoring production infrastructure.

## 11. Conclusion

The initial load-testing exercise established that the FlexiMeal backend's health endpoints, database connectivity, and authenticated published-messes API worked successfully under a small controlled workload.

The most meaningful result was the successful five-VU test of the actual application endpoint, with 99 requests, 100% check success, and a P95 response time of approximately 768 ms.

This is an encouraging starting point for the planned college soft launch. However, further database profiling, endpoint coverage, and controlled scalability testing are required before estimating real-world user capacity.

**Current status: Initial application-level load-test baseline established.**
