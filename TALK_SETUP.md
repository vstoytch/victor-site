# Setting up "Talk with me"

The chat, accounts and call set-up use Google Firebase (free plan). Calls themselves go directly between the two browsers.

1. Go to https://console.firebase.google.com, click **Create a project** (any name, Google Analytics not needed).
2. **Build > Authentication > Get started**, choose **Email/Password**, switch it on, save.
3. **Build > Firestore Database > Create database**. Pick a location in Europe (for example `europe-west1`), start in **production mode**.
4. In Firestore, open the **Rules** tab, paste the contents of `firestore.rules`, replace `OWNER_EMAIL_HERE` with the email you will sign up with, and click **Publish**.
5. **Project settings** (gear icon) > **Your apps** > the web icon `</>`. Give it a name, skip Hosting, and copy the `firebaseConfig` object.
6. In `index.html`, find `const FIREBASE_CONFIG = null;` and replace `null` with that object.
7. Open your site, go to **Talk**, create an account with the owner email, click the link in the verification email, then tap **I’ve verified it**. You will see your inbox.

Visitors must click the link in their verification email before they can message you, call you or appear in the city. This stops throwaway accounts from spamming you.

Keep the page open (with "Show me as online" ticked) to receive calls. Turn on **Enable alerts** to get a notification when a message arrives while the tab is in the background.

Calls connect directly between browsers. On some strict networks (some company Wi-Fi or mobile carriers) a direct connection is impossible; adding a TURN server to the `ICE` list in `index.html` fixes that.

## The shared city in the game (NEON CITY)

Signed-in visitors show up in the game, can see each other move, chat and wave. Live positions go through Firebase **Realtime Database** (it is built for this and stays free at this size).

1. In the Firebase console: **Build > Realtime Database > Create Database**. Choose **United States (us-central1)** and start in **locked mode**.
2. Open its **Rules** tab, paste the contents of `database.rules.json`, replace each `OWNER_EMAIL_HERE` (there are 3) with the same owner email you used in the Firestore rules, and click **Publish**.
3. At the top of the **Data** tab you'll see the database address. If it is `https://victor-site-fcc2d-default-rtdb.firebaseio.com`, nothing else is needed. If it is different (another region), put it in `databaseURL` in `FIREBASE_CONFIG` in `index.html`.

As the owner you appear as ★ Host ★ with a gold marker. Typing `/clear` in the game chat while signed in as the owner clears the public chat.
