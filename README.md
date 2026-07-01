# Kya Khayein? 🍛

> Stop arguing. Start eating.

A group lunch voting app for office teams. The host suggests nearby restaurants, everyone ranks them, the winner is announced — and you can split the bill over WhatsApp.

## Tech stack

- **Frontend**: React + TypeScript + Vite
- **Backend**: Firebase (Firestore, Anonymous Auth, Cloud Functions, Hosting)
- **Restaurant data**: Google Places API (proxied server-side)

## Local development

```bash
# Install dependencies
npm install
cd functions && npm install && cd ..

# Start emulators (requires Java)
export PATH="/opt/homebrew/opt/openjdk/bin:$PATH"
npx firebase emulators:start --only auth,firestore,functions --project kyakhayein

# Start dev server (separate terminal)
npm run dev
```

Open `http://localhost:5174`

## Environment setup

Copy `.env.example` to `.env.local` and fill in your Firebase project values:

```bash
cp .env.example .env.local
```

Add your Google Places API key to `functions/.secret.local`:
```
PLACES_API_KEY=your_key_here
```

## Deploying

```bash
# 1. Login
npx firebase login

# 2. Set Places API key as a secret
npx firebase functions:secrets:set PLACES_API_KEY

# 3. Build functions
cd functions && npx tsc && cd ..

# 4. Deploy everything
npm run build
npx firebase deploy
```

Live at: https://kyakhayein.web.app
