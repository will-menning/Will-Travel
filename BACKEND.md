# Connecting the WayWil backend

WayWil saves its data in **Supabase**, a hosted database service. Accounts, trips, the plan, votes, chat, polls and shared bills all live there, and everyone on a trip sees changes instantly.

You only need to do this once. It takes about 15 minutes and costs nothing to start.

## What you'll need

| Account | Needed for | Cost |
| --- | --- | --- |
| **Supabase** (supabase.com) | Storing everything and signing people in | Free to start. $25/month on the Pro plan once real people use it. |
| **Brevo** (brevo.com), or another email service | Sending sign-in codes to anyone (step 5) | Free for up to 300 emails a day |
| Venmo, PayPal, Cash App | Nothing for you to set up. Each traveler adds their own username in the app. | Free |

## 1. Make a Supabase project

1. Go to **supabase.com** and sign up (signing in with GitHub is easiest).
2. Click **New project**.
   - Name: `waywil`
   - Database password: click **Generate**, then save it in your password manager. The app never needs it.
   - Region: pick the one closest to most of your travelers.
3. Click **Create new project** and wait a minute or two while it sets up.

## 2. Create the database

1. In your project, open **SQL Editor** in the left menu.
2. Click **New query**.
3. Open the file [`supabase/schema.sql`](supabase/schema.sql) from this repository, copy everything in it, and paste it into the editor.
4. Click **Run**. You should see "Success. No rows returned".

That one file creates every table, the safety rules that keep each trip private to its members, and live updates. It's safe to run again later if the file changes.

5. Do the same with [`supabase/friends.sql`](supabase/friends.sql). It adds each person's own friends list (the Friends screen). Only you can see or change your list.

## 3. Connect the app

Already done: the app is connected to the WayWil Supabase project (`dmrjhrwmwpgryhhanbgd`). The Project URL and Publishable key are in `src/lib/supabase.ts`. Both are meant to be public, so it's fine that they ship inside the app. **Never** put the *secret* key or the database password in the app.

To point the app at a different project (say, a test copy), copy `.env.example` to `.env` and fill in that project's values. To run on sample data without any backend, put `EXPO_PUBLIC_DEMO=1` in `.env`.

## 4. Try it yourself

1. In a terminal in this folder, run `npm install`, then `npx expo start`.
2. Open the app on your phone with Expo Go (scan the QR code), or press `w` for the web.
3. Type the email you used for Supabase and tap **Email me a sign-in code**.
4. Supabase's built-in email sends a **link**, not a code. Long-press the "Sign in" link in the email, copy it, and paste it into the code box in the app. (Step 5 switches this to a 6-digit code.)
5. Fill in your name, then tap **Start or join a trip**.

The built-in email only sends to people on your Supabase team, and only 2 emails an hour. That's fine for trying it out, but not for friends. Step 5 fixes that.

## 5. Let anyone sign in (do this before inviting friends)

Supabase needs your own email service to send sign-in emails to everyone.

1. Sign up at **brevo.com** (free).
2. In Brevo, add and verify the address the emails should come from (for example `hello@yourdomain.com`, or your own email to start).
3. In Brevo, open **SMTP & API → SMTP** and note the server, port, login and generate an SMTP key.
4. In Supabase, open **Authentication → Emails → SMTP Settings**, turn on **Enable custom SMTP**, and fill in:
   - Sender email: the address you verified in Brevo
   - Sender name: `WayWil`
   - Host `smtp-relay.brevo.com`, port `587`, and the login and SMTP key from Brevo
5. Still in **Authentication → Emails → Templates**, open **Magic Link**:
   - Subject: `Your WayWil code`
   - Body: copy everything from [`supabase/templates/sign-in-code.html`](supabase/templates/sign-in-code.html)
   - Save. Do the same for **Confirm signup**.
6. In **Authentication → Rate Limits**, raise "emails sent per hour" to about 100.

Now everyone gets a 6-digit code by email and types it into the app. No passwords.

## How payments work

WayWil never holds anyone's money, so there's no payment account for you to manage and no fees.

- Anyone on a trip adds a bill they paid in **Shared bills**. Bills are split evenly between everyone on the trip.
- The app works out the fewest payments that settle everything ("Ben owes Ann $45").
- Each person adds their **Venmo**, **PayPal.me** or **Cash App** name in **Me → Edit profile**.
- The person who owes taps **Pay with Venmo** (or PayPal, or Cash App). The payment app opens with the amount and a note filled in. After paying, they tap **I've paid this**, and the balance updates for everyone.
- Venmo and Cash App only work in US dollars. PayPal works in other currencies too.

### Paying for WayWil itself (later)

When the app goes into the App Store and Google Play, Apple and Google require their own in-app purchases for paying for an app or its features, and they take a cut (15% for small developers). That needs:

- an **Apple Developer** account ($99/year) and a **Google Play Console** account ($25 once)
- optionally **RevenueCat** (free until you earn $2,500 a month), which makes in-app purchases much easier to build

Donations to support an app also go through in-app purchases on iPhone. This is the next money step once the app is in testers' hands.

## Good to know

- **Free projects pause after a week with no activity.** Open the Supabase dashboard and click **Restore** if that happens. Switch to the Pro plan ($25/month) before real trips depend on it.
- The free plan covers 50,000 monthly users and a 500 MB database, far more than you'll need at first.
- To see the data, open **Table Editor** in Supabase.
- If something changes in `supabase/schema.sql` later, paste it into the SQL Editor and run it again.
- Deleting a trip: only the person who created it (the organizer) sees **Delete trip** at the bottom of the Plan tab. It asks them to type "delete" first, then removes the trip and everything in it for everyone.

## What's saved, and what's still sample data

| Saved and shared live | Still sample data |
| --- | --- |
| Accounts and profiles (name, home, payment apps) | Map and live locations |
| Trips, invite codes, members, organizers | Achievements and passport stamps |
| Plan: dates, flights and lodging options, votes, confirmed choices | Calendar events |
| Team chat, emoji reactions, polls | Friends list |
| Shared bills and pay-backs | Settings switches |
| Updates (the bell icon) | |

## For developers

- Database and safety rules: `supabase/schema.sql`. Every table has row level security. Trip creation, joining, confirming a step and changing roles go through `security definer` functions (`create_trip`, `join_trip`, `confirm_step`, `set_member_role`). Members can't change roles, invite codes or steps directly.
- App data layer: `src/state/TripStore.tsx`. Demo mode and live mode share one interface (`useTrip()`). Live mode reloads the current trip whenever Supabase Realtime reports a change on any of its tables.
- Supabase client: `src/lib/supabase.ts` (session stored with `expo-sqlite/localStorage`).
- Settle-up math and payment links: `src/lib/money.ts`.
- To run a full local copy: install Docker and the Supabase CLI, copy `schema.sql` into `supabase/migrations/`, and run `npx supabase start`.
