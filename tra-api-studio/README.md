# TRA API Studio

**TRA API Studio** is a standalone, production-ready API management platform where developers can sign up, generate and manage hashed API keys, monitor usage analytics, test endpoints in an interactive playground, and administer rate limits.

## Features

- **User Authentication**: Sign up, login, and HTTP-only HMAC-signed session cookies.
- **API Key Management**: Generate `tra_live_...` keys (shown once, stored as SHA-256 hashes), copy, revoke, and regenerate.
- **API Dashboard**: Total, successful, and failed request counters, usage bar chart, and request history.
- **API Playground**: Test `GET`, `POST`, `PUT`, `DELETE` endpoints with custom headers and JSON body.
- **Developer Docs**: Authentication guide, endpoint reference, JavaScript & Python examples, and error codes.
- **Admin Dashboard**: Manage users, monitor API usage, set per-key rate limits, and disable abusive keys.
- **Rate Limiting**: Server-side per-minute rate limiting on `/api/v1/*` endpoints.

## Setup & Deployment

1. Install dependencies:
   ```bash
   cd tra-api-studio
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase & secret values.
3. Run locally:
   ```bash
   npm run dev
   ```
4. Deploy to Vercel:
   Set the **Root Directory** to `tra-api-studio` in Vercel Project Settings, add the environment variables from `.env.example`, and deploy.
