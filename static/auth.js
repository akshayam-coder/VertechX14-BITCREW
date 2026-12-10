
"use strict";

import { auth } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

// Get HTML elements
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

// Display messages on the page
function showMessage(text, success = false) {
    if (message) {
        message.textContent = text;
        message.style.color = success ? "green" : "red";
    }
}

// Check whether JavaScript is loading
console.log("GhostPaper auth.js is loading!");

// ==============================
// REGISTRATION
// ==============================

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        showMessage("Creating account...", true);

        try {
            await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            showMessage("Registration successful!", true);

            window.location.href = "questions.html";

        } catch (error) {
            console.error("Registration error:", error);
            showMessage(error.message);
        }
    });
}

// ==============================
// LOGIN
// ==============================

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        showMessage("Logging in...", true);

        try {
            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            showMessage("Login successful!", true);

            window.location.href = "questions.html";

        } catch (error) {
            console.error("Login error:", error);
            showMessage(error.message);
        }
    });
}
