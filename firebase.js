import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCJHVYf2hZk-S2Mz22vzpTmNwXCnTqygXk",
  authDomain: "champions-c4e6c.firebaseapp.com",
  projectId: "champions-c4e6c",
  storageBucket: "champions-c4e6c.firebasestorage.app",
  messagingSenderId: "802256383242",
  appId: "1:802256383242:web:500003052ac478d471def3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

// Gives the current user. The visitor sees no login screen:
// Firebase silently creates an anonymous id the first time, then remembers it in the browser.
export function getUser() {
  return new Promise(function (resolve, reject) {
    const stop = onAuthStateChanged(auth, async function (user) {
      stop();
      if (user) {
        resolve(user);
        return;
      }
      try {
        const credential = await signInAnonymously(auth);
        resolve(credential.user);
      } catch (error) {
        reject(error);
      }
    });
  });
}
