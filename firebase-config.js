// STEP 3 of the setup guide: paste your Firebase web app settings here.
// Firebase console > Project settings > General > Your apps > Web app > "SDK setup and configuration" > Config.
export const firebaseConfig = {
  apiKey: "AIzaSyAH37bGIBDWcrm7t8WkAbbmHzPrJ0_T0uc",
  authDomain: "family-welfare-fund-14dfb.firebaseapp.com",
  projectId: "family-welfare-fund-14dfb",
  storageBucket: "family-welfare-fund-14dfb.firebasestorage.app",
  messagingSenderId: "391038192274",
  appId: "1:391038192274:web:4999ea061398ca16f3744b",
};

// The main admin. Use the same email in firestore.rules (near the top).
export const ADMIN_EMAIL = "junaid@gmx.us";

// Optional extras (leave empty if you do not use them; see README):
// App Check (reCAPTCHA v3 site key) blocks copies of the app on other web addresses.
export const APP_CHECK_SITE_KEY = "";
// Web address of the assistant's Cloud Function, for real AI answers (needs the Blaze plan).
export const ASSISTANT_URL = "";
