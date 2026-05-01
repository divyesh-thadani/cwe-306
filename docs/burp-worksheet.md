# Burp Worksheet: CWE-306 + Broken Access Control Lab

Target: `http://localhost:3000`

Use this worksheet while testing in Burp Suite Community/Professional.

## 0) Burp Setup Checklist
- [ ] Proxy running (`127.0.0.1:8080`)
- [ ] Browser configured to Burp proxy
- [ ] Intercept ON for first capture, then OFF for replay work
- [ ] Scope set to `http://localhost:3000`
- [ ] Target map shows discovered routes

## 1) Baseline Auth Flow Capture
Goal: capture a normal user login and authenticated request.

1. Send login request:
   - `POST /api/auth/login`
   - Body: `{"username":"alice","password":"alice123"}`
2. Extract `token` from response.
3. Send authenticated request:
   - `GET /api/me`
   - Header: `Authorization: Bearer <token>`

Evidence to save:
- [ ] Request/response pair for login
- [ ] Request/response pair for `/api/me`

## 2) Test Case A: CWE-306 Missing Auth on Critical Function
Endpoint: `POST /api/admin/maintenance/reindex`

Steps:
1. In Repeater, craft request **without** `Authorization` header.
2. Body: `{"requestedBy":"burp-attacker"}`
3. Send.

Expected secure behavior:
- `401` or `403`

Observed vulnerable behavior:
- [ ] `200 OK`
- [ ] Critical action accepted (jobId returned)

Notes:
- CWE: `CWE-306 Missing Authentication for Critical Function`
- Risk: unauthenticated attacker can trigger privileged operations.

## 3) Test Case B: CWE-306 Missing Auth on API Key Reset
Endpoint: `POST /api/keys/reset`

Steps:
1. Send request with no token.
2. Body: `{"userId":"u2"}`

Expected:
- `401/403`

Observed:
- [ ] `200 OK`
- [ ] API key returned for another user

Impact:
- Account/API takeover potential.

## 4) Test Case C: Horizontal BOLA (IDOR)
Endpoint: `GET /api/accounts/:userId`

Steps:
1. Login as Alice, keep bearer token.
2. Request `GET /api/accounts/u1` then `GET /api/accounts/u2` using same token.

Expected:
- Access only own account unless privileged role.

Observed:
- [ ] Alice can read Bob account (`u2`) data.

## 5) Test Case D: Vertical Privilege Escalation (BAC)
Endpoint: `POST /api/admin/users/:userId/role`

Steps:
1. Login as low-priv user (`alice`).
2. Send:
   - `POST /api/admin/users/u1/role`
   - Body: `{"role":"admin"}`
3. Re-login as Alice and decode JWT (Burp Decoder).

Expected:
- Non-admin blocked with `403`

Observed:
- [ ] Role updated as low-privileged user
- [ ] New token contains elevated role

## 6) Test Case E: Business Logic + BAC Abuse
Endpoint: `POST /api/transfers`

Steps:
1. Login as Alice.
2. Send transfer from Bob to Alice:
   - Body: `{"fromUserId":"u2","toUserId":"u1","amount":500}`

Expected:
- Source account ownership enforced.

Observed:
- [ ] Transfer succeeds from unauthorized source account.

## 7) Reporting Worksheet Template

### Finding ID
- Example: `BAC-001`

### Title
- Example: `Unauthenticated access to critical maintenance endpoint`

### CWE
- `CWE-306`

### Endpoint / Method
- `POST /api/admin/maintenance/reindex`

### Severity
- High / Critical (choose with business context)

### Preconditions
- None (unauthenticated)

### Reproduction Steps
1. ...
2. ...
3. ...

### Actual Result
- ...

### Expected Result
- ...

### Impact
- ...

### Remediation
- Enforce authentication middleware (`authRequired`)
- Enforce role authorization (`roleRequired(["admin"])`)
- Add server-side audit logging for critical actions

### Evidence
- Burp request/response IDs or screenshots

## 8) Burp Extensions (Optional)
- Logger++ for organized logs
- JWT Editor for token analysis
- Autorize for access-control checks

## 9) Real-World Testing Habits
- Always compare unauthorized vs authorized responses.
- Re-test endpoints with:
  - no token
  - other-user token
  - lower-privilege token
- Track status code, response length, and state changes.

