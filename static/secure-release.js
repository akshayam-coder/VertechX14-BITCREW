
"use strict";

import { auth } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

import {
    loadUserData,
    saveUserData,
    deleteUserData
} from "./firestore-data.js";

// =====================================
// DOM ELEMENTS
// =====================================

const $ = id => document.getElementById(id);

let currentUser = null;
let allExams = [];
let allCentres = [];
let allReleases = [];
let editingReleaseId = null;
let ready = false;

// =====================================
// HELPERS
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showMessage(message, type = "") {
    const element = $("releaseMessage");

    if (!element) return;

    element.textContent = message;
    element.className = "message";

    if (type) {
        element.classList.add(type);
    }
}

function getLocalDateTime(date) {
    const value = new Date(date);

    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    const hours = String(value.getHours()).padStart(2, "0");
    const minutes = String(value.getMinutes()).padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// =====================================
// NOTIFICATIONS
// =====================================

function addNotification(title, message) {
    if (!currentUser) return;

    try {
        const key =
            `ghostpaper_notifications_${currentUser.uid}`;

        const notifications = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        notifications.unshift({
            id: crypto.randomUUID(),
            title,
            message,
            category: "Secure Release",
            time: new Date().toISOString(),
            read: false
        });

        localStorage.setItem(
            key,
            JSON.stringify(notifications.slice(0, 50))
        );

    } catch (error) {
        console.error("Notification error:", error);
    }
}

// =====================================
// LOAD DATA
// =====================================

async function loadReleaseData() {
    try {
        allExams = await loadUserData(
            currentUser.uid,
            "exams"
        );

        allCentres = await loadUserData(
            currentUser.uid,
            "centres"
        );

        allReleases = await loadUserData(
            currentUser.uid,
            "secureReleases"
        );

        populateExamOptions();
        populateCentreOptions();
        renderReleases();

        ready = true;

        $("releaseSubmitButton").disabled = false;

        console.log("Secure Release data loaded.");

    } catch (error) {
        console.error("Secure Release loading error:", error);

        showMessage(
            "Unable to load release data. Check Firestore permissions.",
            "error"
        );
    }
}

// =====================================
// EXAMINATION OPTIONS
// =====================================

function populateExamOptions() {
    const select = $("releaseExam");

    if (!select) return;

    select.innerHTML =
        '<option value="">Select Examination Paper</option>';

    allExams.forEach(exam => {
        const option = document.createElement("option");

        option.value = exam.id;
        option.textContent =
            `${exam.title} - ${exam.subject}`;

        select.appendChild(option);
    });

    if (!allExams.length) {
        showMessage(
            "No examination papers found. Create an examination paper first.",
            "error"
        );
    }
}

// =====================================
// CENTRE OPTIONS
// =====================================

function populateCentreOptions() {
    const select = $("releaseCentre");

    if (!select) return;

    select.innerHTML =
        '<option value="">Select Examination Centre</option>';

    const activeCentres = allCentres.filter(
        centre =>
            String(centre.status).toLowerCase() === "active"
    );

    activeCentres.forEach(centre => {
        const option = document.createElement("option");

        option.value = centre.id;
        option.textContent = centre.name;

        select.appendChild(option);
    });

    if (!activeCentres.length) {
        showMessage(
            "No active examination centres found. Add an active centre first.",
            "error"
        );
    }
}

// =====================================
// RESET FORM
// =====================================

function resetReleaseForm() {
    $("releaseForm").reset();

    $("releaseId").value = "";

    editingReleaseId = null;

    $("releaseSubmitButton").textContent =
        "Schedule Release";

    $("cancelReleaseEdit").classList.add("hidden");

    showMessage("");
}

// =====================================
// SCHEDULE OR UPDATE RELEASE
// =====================================

async function saveRelease(event) {
    event.preventDefault();

    if (!currentUser || !ready) {
        showMessage("Please wait for your data to load.", "error");
        return;
    }

    const examId = $("releaseExam").value;
    const centreId = $("releaseCentre").value;
    const releaseDate = $("releaseDate").value;
    const releaseTime = $("releaseTime").value;
    const notes = $("releaseNotes").value.trim();

    if (!examId || !centreId || !releaseDate || !releaseTime) {
        showMessage(
            "Please complete all required release details.",
            "error"
        );
        return;
    }

    const exam = allExams.find(
        item => String(item.id) === String(examId)
    );

    const centre = allCentres.find(
        item =>
            String(item.id) === String(centreId) &&
            String(item.status).toLowerCase() === "active"
    );

    if (!exam) {
        showMessage("Selected examination paper was not found.", "error");
        return;
    }

    if (!centre) {
        showMessage("Selected centre is unavailable or inactive.", "error");
        return;
    }

    const scheduledAt = new Date(
        `${releaseDate}T${releaseTime}`
    );

    if (Number.isNaN(scheduledAt.getTime())) {
        showMessage("Enter a valid release date and time.", "error");
        return;
    }

    if (scheduledAt.getTime() <= Date.now()) {
        showMessage(
            "Choose a future date and time for the release.",
            "error"
        );
        return;
    }

    const button = $("releaseSubmitButton");
    button.disabled = true;

    try {
        const now = new Date().toISOString();

        const existing = allReleases.find(
            item => String(item.id) === String(editingReleaseId)
        );

        if (existing && existing.status === "Released") {
            showMessage(
                "A released examination cannot be rescheduled.",
                "error"
            );
            return;
        }

        const release = {
            id: editingReleaseId || `release-${crypto.randomUUID()}`,

            examId: exam.id,
            examTitle: exam.title,
            subject: exam.subject,

            centreId: centre.id,
            centreName: centre.name,
            centreAddress: centre.address,

            scheduledAt: scheduledAt.toISOString(),
            notes,

            status: "Scheduled",

            createdAt: existing?.createdAt || now,
            updatedAt: now
        };

        await saveUserData(
            currentUser.uid,
            "secureReleases",
            release
        );

        const wasEditing = Boolean(existing);

        addNotification(
            wasEditing ? "Release Updated" : "Release Scheduled",
            `${exam.title} - ${centre.name}`
        );

        showMessage(
            wasEditing
                ? "Release schedule updated successfully."
                : "Release scheduled successfully.",
            "success"
        );

        resetReleaseForm();

        allReleases = await loadUserData(
            currentUser.uid,
            "secureReleases"
        );

        renderReleases();

    } catch (error) {
        console.error("Release save error:", error);

        showMessage(
            "Unable to save release details. Check Firestore permissions.",
            "error"
        );

    } finally {
        button.disabled = false;
    }
}

// =====================================
// EDIT RELEASE
// =====================================

function editRelease(id) {
    const release = allReleases.find(
        item => String(item.id) === String(id)
    );

    if (!release || release.status === "Released") {
        return;
    }

    editingReleaseId = release.id;

    $("releaseId").value = release.id;
    $("releaseExam").value = release.examId;
    $("releaseCentre").value = release.centreId;

    const localDateTime = getLocalDateTime(release.scheduledAt);

    $("releaseDate").value = localDateTime.split("T")[0];
    $("releaseTime").value = localDateTime.split("T")[1];

    $("releaseNotes").value = release.notes || "";

    $("releaseSubmitButton").textContent =
        "Update Release";

    $("cancelReleaseEdit").classList.remove("hidden");

    showMessage("Editing release schedule.");

    $("releaseForm").scrollIntoView({
        behavior: "smooth"
    });
}

// =====================================
// MARK RELEASE AS RELEASED
// =====================================

async function markAsReleased(id) {
    const release = allReleases.find(
        item => String(item.id) === String(id)
    );

    if (!release || release.status !== "Scheduled") {
        return;
    }

    if (Date.now() < new Date(release.scheduledAt).getTime()) {
        alert("This release is not scheduled to start yet.");
        return;
    }

    const confirmed = confirm(
        `Mark "${release.examTitle}" for ${release.centreName} as released?`
    );

    if (!confirmed) return;

    try {
        const updatedRelease = {
            ...release,
            status: "Released",
            releasedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        await saveUserData(
            currentUser.uid,
            "secureReleases",
            updatedRelease
        );

        addNotification(
            "Paper Release Recorded",
            `${release.examTitle} was marked as released to ${release.centreName}.`
        );

        showMessage(
            "Release status updated successfully.",
            "success"
        );

        allReleases = await loadUserData(
            currentUser.uid,
            "secureReleases"
        );

        renderReleases();

    } catch (error) {
        console.error("Release status error:", error);

        showMessage(
            "Unable to update release status.",
            "error"
        );
    }
}

// =====================================
// DELETE RELEASE
// =====================================

async function deleteRelease(id) {
    const release = allReleases.find(
        item => String(item.id) === String(id)
    );

    if (!release) return;

    if (release.status === "Released") {
        alert("A released record cannot be deleted.");
        return;
    }

    if (!confirm("Delete this release schedule?")) return;

    try {
        await deleteUserData(
            currentUser.uid,
            "secureReleases",
            id
        );

        addNotification(
            "Release Schedule Deleted",
            `${release.examTitle} - ${release.centreName}`
        );

        if (String(editingReleaseId) === String(id)) {
            resetReleaseForm();
        }

        allReleases = await loadUserData(
            currentUser.uid,
            "secureReleases"
        );

        renderReleases();

        showMessage(
            "Release schedule deleted successfully.",
            "success"
        );

    } catch (error) {
        console.error("Release delete error:", error);

        showMessage(
            "Unable to delete release schedule.",
            "error"
        );
    }
}

// =====================================
// DISPLAY RELEASE HISTORY
// =====================================

function renderReleases() {
    const container = $("releaseList");

    if (!container) return;

    container.replaceChildren();

    if (!allReleases.length) {
        const empty = document.createElement("p");

        empty.textContent =
            "No examination releases scheduled yet.";

        container.appendChild(empty);

        return;
    }

    const sortedReleases = [...allReleases].sort(
        (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
    );

    sortedReleases.forEach(release => {
        const card = document.createElement("div");

        card.className = "release-record";

        const heading = document.createElement("h3");
        heading.textContent = release.examTitle || "Examination";

        const subject = document.createElement("p");
        subject.textContent = "Subject: " + (release.subject || "-");

        const centre = document.createElement("p");
        centre.textContent = "Centre: " + (release.centreName || "-");

        const address = document.createElement("p");
        address.textContent =
            "Address: " + (release.centreAddress || "-");

        const scheduled = document.createElement("p");

        scheduled.textContent =
            "Scheduled: " +
            new Date(release.scheduledAt).toLocaleString();

        const status = document.createElement("p");
        status.textContent = "Status: " + release.status;

        status.className =
            "release-status " +
            (release.status === "Released"
                ? "released"
                : "scheduled");

        const notes = document.createElement("p");
        notes.textContent = "Notes: " + (release.notes || "None");

        card.append(
            heading,
            subject,
            centre,
            address,
            scheduled,
            status,
            notes
        );

        if (release.status === "Released") {
            const releasedAt = document.createElement("p");

            releasedAt.textContent =
                "Recorded as released: " +
                new Date(release.releasedAt).toLocaleString();

            card.appendChild(releasedAt);
        }

        const actions = document.createElement("div");
        actions.className = "release-actions";

        if (release.status === "Scheduled") {
            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", () => {
                editRelease(release.id);
            });

            const releaseButton = document.createElement("button");

            releaseButton.type = "button";
            releaseButton.textContent = "Mark as Released";

            releaseButton.addEventListener("click", () => {
                markAsReleased(release.id);
            });

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.className = "danger-button";

            deleteButton.addEventListener("click", () => {
                deleteRelease(release.id);
            });

            actions.append(
                editButton,
                releaseButton,
                deleteButton
            );
        }

        card.appendChild(actions);
        container.appendChild(card);
    });
}

// =====================================
// INITIALIZATION
// =====================================

function initializeSecureRelease() {
    const requiredIds = [
        "releaseForm",
        "releaseId",
        "releaseExam",
        "releaseCentre",
        "releaseDate",
        "releaseTime",
        "releaseNotes",
        "releaseMessage",
        "releaseList",
        "releaseSubmitButton",
        "cancelReleaseEdit"
    ];

    const missing = requiredIds.filter(id => !$(id));

    if (missing.length) {
        console.error(
            "Missing Secure Release HTML elements:",
            missing
        );

        return;
    }

    $("releaseSubmitButton").disabled = true;

    $("releaseForm").addEventListener(
        "submit",
        saveRelease
    );

    $("cancelReleaseEdit").addEventListener(
        "click",
        resetReleaseForm
    );

    onAuthStateChanged(auth, async user => {
        if (!user) {
            window.location.replace("login.html");
            return;
        }

        currentUser = user;

        ready = false;

        await loadReleaseData();
    });
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeSecureRelease
    );
} else {
    initializeSecureRelease();
}
