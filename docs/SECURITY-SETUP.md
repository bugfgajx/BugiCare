# HTTPS and optional MFA

## HTTPS

Obtain a certificate/key appropriate to your hostname. For a local demonstration use a locally issued certificate and import its issuing CA into Postman's certificate settings. Keep certificate verification enabled. Do not commit private keys or modify a machine-wide trust store just for this project.

Set in your ignored `.env`:

```dotenv
TLS_KEY_PATH=certs/server.key
TLS_CERT_PATH=certs/server.crt
PORT=3443
```

Start normally and use `https://localhost:3443/api/v1` as Postman's baseUrl. Both paths are required together. `NODE_ENV=production` refuses to start without TLS configuration; default development uses HTTP bound to loopback. Restart after configuration changes.

The delivered workspace demonstration remains on HTTP port 3000 for convenience. HTTPS was separately tested on port 3443 with a short-lived test certificate trusted explicitly by the test client; it was not installed into the operating system's trust store. Obtain your own valid certificate for continued HTTPS use.

To reproduce the HTTPS test after building, set TEST_TLS_KEY_PATH, TEST_TLS_CERT_PATH and TEST_TLS_CA_PATH to your test server key, certificate and issuing CA, then run `npm run test:https`. It starts and stops a separate test server on port 3443 and checks startup, protected access and login with certificate validation enabled.

## Configure MFA encryption

Generate a separate encryption key locally:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put the result in MFA_ENCRYPTION_KEY in `.env`. Preserve this key securely across restarts. Changing or losing it makes existing enrolled secrets unreadable. It is separate from JWT_SECRET. Never publish it. The prepared workspace has a randomly generated local key already.

## Enroll using Postman

Use a fictional test account you control. Normal login is unchanged until that account enables MFA.

1. Log in and retain the bearer token.
2. POST `/api/v1/auth/mfa/setup` with that token and `{ "password": "<current password>" }`.
3. Privately add the returned secret to your authenticator app as a time-based six-digit code (SHA1, 30-second period). The response also includes a standard otpauth URL. This is the only enrollment response; no QR image or external service is needed.
4. POST `/api/v1/auth/mfa/enable` with the current password and the authenticator's `otp` string. On success all old tokens are revoked.
5. Wait for a fresh code, then POST `/auth/login` with email, password and otp. A code cannot be reused after successful verification. A one-step clock tolerance is allowed; synchronize your device clock.
6. To disable, use an MFA-authenticated bearer token, current password and another fresh code with POST `/auth/mfa/disable`. All earlier tokens are revoked again. Log in afresh.

Each MFA operation returns 200 on success. Missing/invalid/reused codes return 401; invalid lifecycle requests return 400. The setup response and login response use Cache-Control: no-store. Secrets are encrypted with AES-256-GCM, bound to the user ID, and omitted from ordinary API results. Verification consumes counters while holding the account row lock.

The default Postman collection covers unauthorized access to all three MFA routes without enrolling the shared seed accounts. `npm run test:mfa` exercises the full lifecycle on a newly created fictional account, including encrypted storage and replay rejection. Tests must be separated by the 60-second login-limit window when sharing one running API.

No recovery-code or lost-authenticator reset workflow is implemented. Do not enable MFA on an account needed for a presentation unless you can retain access to its authenticator. Deployment still needs reviewed recovery and operational controls.
