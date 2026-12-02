# Will Travel

An app that makes planning trips with big groups easy for everyone. Ad-free.

This is the real app version of the Will Travel prototype. It runs on iPhone, Android and the web from one set of code, built with [Expo](https://expo.dev) and React Native. Right now every screen uses sample data (a Lisbon trip with 8 people). Real accounts, chat and saved trips come once a backend is added.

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
| `src/data/sample.ts` | The pretend trip, people, flights and messages. |
| `src/state/TripStore.tsx` | Keeps track of votes, chat messages and bills while the app runs. |
| `src/theme.ts` | The app's colors, for light and dark mode. |

## Screens

- **Loading screen** with the Route W logo and random travel jokes
- **Sign in** (pretend for now)
- **Home**: next trip, countdown, planning progress, shortcuts
- **Plan**: dates, flights, lodging, costs, in that order, with shared bills
- **Chat**: team chat, dinner poll, emoji reactions
- **Map**: sketch map of Lisbon with places and teammates
- **Me**: profile, passport stamps, achievements
- **Calendar**, **Updates**, **Friends**, **Settings**, **Host a trip**

## What comes next

1. Backend for real accounts, chat and saved trips (Supabase or Firebase)
2. Real maps (Mapbox or Google Maps)
3. Payments and bill splitting (Stripe)
4. Apple and Google developer accounts, then testing with friends
