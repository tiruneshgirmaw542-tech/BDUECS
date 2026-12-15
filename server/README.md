# BDU Clearance Server

This folder contains the backend server for the BDU clearance system.

## Setup

1. Open a terminal in `server`
2. Run `npm install`
3. Copy `.env.example` to `.env` and set `MONGODB_URL` to your MongoDB connection string. A local MongoDB server must be running to use the example URL.
4. Start the server with `npm run dev` or `npm start`

The server listens on port `5012` by default, matching the frontend development proxy. Set `PORT` in `.env` to override it.

## Password recovery by email

Password recovery sends a six-digit OTP to the email address saved on the matching active account. Configure and enable SMTP in Admin Settings > Email Settings, then use the Email Settings test connection to confirm delivery. You can also configure SMTP in `server/.env` with `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, and `EMAIL_FROM`; restart the backend after changing these values. For Gmail, use `smtp.gmail.com`, port `587`, `SMTP_SECURE=false`, your full Gmail address as `SMTP_USER` and `EMAIL_FROM`, and a Google App Password as `SMTP_PASS` (not your regular Gmail password). Keep credentials private. If an SMTP password is stored in Admin Settings, set `SMTP_PASSWORD_ENCRYPTION_KEY` in `server/.env` as described below.

The user can enter an Employee ID, username, or registered email address to identify the account; the code is sent only to that account's saved email, not an arbitrary address entered in the form. The code expires after five minutes and is limited to five failed attempts. The OTP and subsequent reset grant are stored only as hashes. Recovery requests are rate-limited by IP, account existence and email addresses are not returned, and a successful password change invalidates existing JWT sessions. Serve the production frontend and API over HTTPS.

## AI assistant

The login-page and authenticated dashboard assistants use an OpenAI-compatible chat-completions API for general system guidance. Configure it in `server/.env` and restart the backend:

```env
AI_API_KEY=your_provider_api_key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

`AI_BASE_URL` is optional and should be the provider API root (ending in `/v1`, not `/chat/completions`). The key stays on the server and is never sent to the browser. The login assistant sends the user's question and recent conversation, plus public aggregate university data, to the configured provider.

The dashboard assistant requires a valid JWT and limits live clearance data to the signed-in user's permissions: employees see their own workflow, department heads see requests assigned to them, officers see their approval lane, and HR/Admin see system-wide summaries. Clearance statuses, approval records, certificates, and chat history are retrieved and stored by the backend. Those database records and saved conversation history are not sent to the AI provider; only general system questions are sent. Do not include passwords or private identifiers in chat. Configure an AI provider only if your organization approves sending general chat questions to it.

Authenticated dashboard endpoints are `GET /api/assistant/dashboard/history`, `DELETE /api/assistant/dashboard/history`, and `POST /api/assistant/dashboard/ask`. Conversation history is stored per authenticated account in MongoDB, with the most recent 40 messages retained. Starting a new chat clears that account's saved conversation.

The chat sends the selected application language (`en` or `am`) with each question. Deterministic database answers and AI-generated guidance use that selected language, regardless of the question's input language. Requests from older clients without a language field fall back to detecting Amharic text.

Without `AI_API_KEY`, supported live database queries (personal status, approval progress, certificate availability, scoped status counts, and active department names) still receive deterministic answers from MongoDB. General system questions require the AI provider. `/api/assistant/status` reports whether a key is configured and whether the database is connected.

Generate a 32-byte encryption key for SMTP passwords and add it to `server/.env`:

```env
SMTP_PASSWORD_ENCRYPTION_KEY=replace_with_64_hex_characters
```

Generate a value locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
Keep this key private and backed up securely; losing or rotating it without decrypting and re-encrypting the stored SMTP password will make that password unusable. Existing plaintext SMTP passwords are encrypted the next time the settings document is saved.

## Notification delivery

In-app notifications are also delivered by email when SMTP is configured in the Admin Settings page. Enable the Email channel and save the SMTP host, port, sender email, and credentials.

SMS delivery uses Twilio. Add these values to `server/.env`, enable the SMS channel in Admin Settings, and store recipient phone numbers in international E.164 format:

```env
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM_NUMBER=+15551234567
```

Restart the server after changing `.env`. Missing email or SMS configuration is logged and does not prevent the in-app notification or clearance workflow from completing.
