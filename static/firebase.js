
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDDyZOHTqYuhOl7nMLgSG2ikU9fQEuYbuU",
    authDomain: "ghostpaper.firebaseapp.com",
    projectId: "ghostpaper",
    storageBucket: "ghostpaper.firebasestorage.app",
    messagingSenderId: "822949053787",
    appId: "1:822949053787:web:4d4d0787c4f9959328467e",
    measurementId: "G-FMS71Y6RLQ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);

console.log("GhostPaper Firebase connected successfully!");
