# Turning on Google Maps

The Map tab uses Google Maps. It works in three places:

| Where | What you see without a key | What you see with a key |
| --- | --- | --- |
| Android phone | Full Google map (in Expo Go) | Full Google map (in store builds too) |
| iPhone | Apple map in Expo Go | Full Google map in store builds |
| Web | A simple Google map of the spot you tap, no pins | Full Google map with pins, flight paths and dropped pins |

Store builds and the web need **one Google Maps key**. Getting it takes about 15 minutes.

## What it costs

Google asks for a credit card, but normal use stays free:

* Phone maps (Android and iPhone): free, no limit.
* Web map: the first 10,000 map loads each month are free. After that it is about $7 per 1,000 loads.

Step 6 below sets a budget alert so you hear about it long before any charge.

## Steps

1. Go to **console.cloud.google.com** and sign in with your Google account.
2. At the top, click the project picker, then **New project**. Name it `WayWil` and click **Create**.
3. Open the menu (☰) > **Billing** and add a credit card. New accounts usually get free trial credit too.
4. Open the menu > **APIs & Services** > **Library**. Search for and **Enable** each of these:
   * Maps JavaScript API (for the web)
   * Maps SDK for Android
   * Maps SDK for iOS
5. Open **APIs & Services** > **Credentials** > **Create credentials** > **API key**. Copy the key (it starts with `AIza`).
6. Open the menu > **Billing** > **Budgets & alerts** > **Create budget**. Set it to $5 a month and keep the email alerts on.
7. Send the key to Claude in the project. It is safe to share there: it gets locked to the WayWil app and website in the next step.

## Locking the key (Claude can walk you through this)

On the key's page under **Credentials**:

* **Application restrictions**: Websites. Add `https://will-menning.github.io/*`, `https://waywil.com/*` and `http://localhost:8081/*`.
* **API restrictions**: Restrict key, and tick the three Maps APIs from step 4.

When the phone apps go to the stores, make two more keys, one restricted to the Android app and one to the iPhone app.

## For developers

Put the key in `.env` (see `.env.example`):

```
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...
# Optional separate keys for store builds (fall back to the one above):
GOOGLE_MAPS_ANDROID_API_KEY=
GOOGLE_MAPS_IOS_API_KEY=
# Optional, for the web's custom pins. Google's DEMO_MAP_ID is used otherwise.
EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID=
```

`app.config.js` passes the phone keys to `react-native-maps` at build time, so a new development or store build is needed after changing them. The web uses `@vis.gl/react-google-maps` (`src/components/GoogleMap.web.tsx`); phones use `react-native-maps` (`src/components/GoogleMap.tsx`).
