# TRA AI

Minimal, modern, premium AI assistant built with Next.js, TypeScript, Tailwind CSS, and Google Gemini API.

## Features

- **Minimal White & Black UI**: Clean ChatGPT-inspired interface optimized for mobile and desktop.
- **5-Key Gemini Rotation**: Server-side `/api/chat` route automatically rotates across `GEMINI_API_KEY_1` through `GEMINI_API_KEY_5` when quota or rate limits are reached.
- **Streaming Responses**: Real-time token streaming with Stop Generating and Regenerate support.
- **Markdown & Code Highlighting**: Rich Markdown rendering with syntax-highlighted, copyable code blocks.
- **Multimodal Input**: Upload images and files for analysis.
- **Bilingual**: Fluent in Khmer (ភាសាខ្មែរ) and English.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Add up to 5 Google Gemini API keys in `.env.local`:
   ```env
   GEMINI_API_KEY_1=your_key_1
   GEMINI_API_KEY_2=your_key_2
   GEMINI_API_KEY_3=your_key_3
   GEMINI_API_KEY_4=your_key_4
   GEMINI_API_KEY_5=your_key_5
   ```

3. Run development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   npm start
   ```

### Required Server Environment Variables
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, never expose to browser)
- `SESSION_SECRET`
- `ADMIN_PASSWORD`

