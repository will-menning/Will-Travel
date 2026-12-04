# Will Travel

An app that makes planning trips with big groups easy for everyone. Ad-free.

This is the real app version of the Will Travel prototype. It runs on iPhone, Android and the web from one set of code, built with [Expo](https://expo.dev) and React Native. Accounts, trips, the plan, chat and shared bills are saved in a Supabase backend and sync to everyone on the trip instantly. Setup and how it works: [BACKEND.md](BACKEND.md). To look around a sample trip without the backend, set `EXPO_PUBLIC_DEMO=1` in a `.env` file.

## Try it on your phone

1. Install **Node.js** (the LTS version) from https://nodejs.org.
2. Install the **Expo Go** app on your phone from the App Store or Google Play.
3. In a terminal, inside this folder, run:
   ```bash
   npm install
   npx expo start
   ```
4. Scan the QR code that appears with your phone's camera (iPhone) or the Expo Go app (Android).

To open it in a web browser instead, press `w` after `npx expo start`.

## What's in here

| Folder | What it holds |
| --- | --- |
| `src/app/` | Every screen. Each file is one screen, and the file name is its address. |
| `src/app/(tabs)/` | The five tabs along the bottom: Home, Plan, Chat, Map, Me. |
| `src/components/` | Pieces used on many screens: buttons, cards, the logo, the loading screen. |
| `src/data/sample.ts` | The sample trip used in demo mode. |
| `src/state/TripStore.tsx` | Loads and saves everything: trips, votes, chat, bills. Talks to Supabase. |
| `src/lib/` | The Supabase connection, money math (who owes whom), and date helpers. |
| `supabase/schema.sql` | The whole database and its safety rules, in one file. |
| `src/theme.ts` | The app's colors, for light and dark mode. |

## Screens

- **Loading screen** with the Route W logo and random travel jokes
- **Sign in** with a 6-digit code sent by email (no passwords)
- **Home**: next trip, countdown, planning progress, shortcuts
- **Plan**: dates, flights, lodging, costs, in that order. Anyone suggests and votes; organizers confirm
- **Shared bills**: add what you paid, see who owes whom, pay back with Venmo, PayPal or Cash App
- **Chat**: live team chat, polls, emoji reactions
- **Map**: sketch map of Lisbon with places and teammates
- **Me**: profile, passport stamps, achievements
- **Updates**: what changed on the trip
- **Start or join a trip** with a 6-letter invite code
- **Calendar**, **Friends**, **Settings**, **Map**, achievements (still sample data)

## What comes next

1. Real maps and live locations (Mapbox or Google Maps)
2. Push notifications to phones
3. Paying for the app and donations through Apple and Google in-app purchases
4. Apple and Google developer accounts, then testing with friends
