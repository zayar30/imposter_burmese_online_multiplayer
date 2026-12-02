# Burmese Imposter

A responsive, installable Imposter party game with an English interface option and Burmese game words. This branch also includes multiplayer rooms for online play and nearby play over Wi-Fi.

## Features

- Play the original pass-the-device game or create/join a multiplayer room.
- Choose English or Burmese for the interface; game words are Burmese.
- Configure player and impostor counts, with validation that impostors cannot equal or exceed the player count.
- Play online using Supabase Realtime signaling and WebRTC, or pair nearby devices on the same Wi-Fi network using QR codes and WebRTC.
- Install as a PWA. Previously cached files can support offline use; online rooms require an internet connection and Supabase configuration.
- Responsive layout for phones, tablets, and desktop.

Bluetooth connections are not supported. Nearby play uses Wi-Fi and QR pairing.

## Run locally

Requirements: Node.js 20 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To create a production build:

```sh
npm run build
```

## Configure online rooms

Create a Supabase project and set its project URL and public anon/publishable key in a local `.env.local` file:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Never put a Supabase `service_role` key in this app. Optional TURN settings are documented in `.env.example`; use only credentials intended for browser clients.

Without Supabase configuration, solo play and nearby Wi-Fi play remain available, but online rooms will not connect.

## Deploy to GitHub Pages

This repository includes a GitHub Actions Pages workflow at `.github/workflows/deploy.yml`. In the repository settings, set Pages' build and deployment source to **GitHub Actions**. The workflow can be run manually from the `online_multiplayer` branch. For online rooms on the hosted site, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as GitHub Actions repository secrets.

The hosted multiplayer copy uses this repository's Pages URL and does not replace the original site's deployment.
