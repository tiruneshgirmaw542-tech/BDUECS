# BDU Clearance Server

This folder contains the backend server for the BDU clearance system.

## Setup

1. Open a terminal in `server`
2. Run `npm install`
3. Start the server with `npm run dev` or `npm start`

The server listens on port `4000` by default and exposes a sample route at `/api/hello`.

## Login-page AI assistant

The login-page assistant uses an OpenAI-compatible chat-completions API. Configure it in `server/.env` and restart the backend:

```env
AI_API_KEY=your_provider_api_key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

`AI_BASE_URL` is optional and should be the provider API root (ending in `/v1`, not `/chat/completions`). The key stays on the server and is never sent to the browser. The assistant sends the user's question and recent conversation, plus public aggregate university data (employee count, active department names/codes, and clearance counts), to the configured provider. It does not send employee profiles or individual clearance records. Do not configure a provider unless your organization approves sending this information to it.

Without `AI_API_KEY`, the assistant still answers supported university questions using live database data, including active departments, system totals, clearance-start instructions, and login/password help. Other general questions clearly indicate that the AI provider needs to be configured. The `/api/assistant/status` endpoint reports whether a key is configured and whether the database is connected.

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
