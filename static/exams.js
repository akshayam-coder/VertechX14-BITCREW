
"use strict";

import { auth } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

import {
    loadUserData,
    saveUserData,
    deleteUserData,
    migrateLegacyData
} from "./firestore-data.js";

const $ = id => document.getElementById(id);

const QUESTIONS_KEY = "ghostPaperQuestions";
const EXAMS_KEY = "ghostPaperExams";

let allQuestions = [];
let allExams = [];
let selectedQuestions = [];
let editingExamId = null;
let currentSelectionMode = "manual";
let currentUser = null;
let ready = false;

/* =====================================
   HELPERS
===================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getQuestionText(q) {
    return String(q.question ?? q.text ?? "");
}

function getQuestionMarks(q) {
    const marks = Number(q.marks);
    return Number.isFinite(marks) && marks > 0 ? marks : 0;
}

function getQuestionSubject(q) {
    return String(q.subject ?? "").trim();
}

function getQuestionTopic(q) {
    return String(q.topic ?? "").trim();
}

function getQuestionDifficulty(q) {
    return String(q.difficulty ?? "").trim();
}

function getQuestionId(q, index) {
    return String(q.id ?? q._id ?? `question-${index}`);
}

function getExamQuestions(exam) {
    return Array.isArray(exam.questions) ? exam.questions : [];
}

function setMessage(id, message, type = "") {
    const element = $(id);
    if (!element) return;

    element.textContent = message;
    element.className = "message";

    if (type) element.classList.add(type);
}

/* =====================================
   LOAD FIRESTORE DATA
===================================== */

function loadQuestions() {
    allQuestions = allQuestions.filter(q =>
        q &&
        getQuestionSubject(q) &&
        getQuestionText(q).trim() &&
        getQuestionMarks(q) > 0
    );

    populateSubjects();
}

function populateSubjects() {
    const select = $("examSubject");
    if (!select) return;

    const previous = select.value;

    const subjects = [...new Set(
        allQuestions.map(getQuestionSubject)
    )].sort();

    select.innerHTML = '<option value="">Select Subject</option>';

    subjects.forEach(subject => {
        const option = document.createElement("option");
        option.value = subject;
        option.textContent = subject;
        select.appendChild(option);
    });

    if (subjects.includes(previous)) {
        select.value = previous;
    }

    if (!subjects.length) {
        $("manualQuestions").innerHTML =
            '<p class="muted">No valid questions found. Add questions first.</p>';
    }
}

function getSubjectQuestions() {
    const subject = $("examSubject").value;

    return subject
        ? allQuestions.filter(q => getQuestionSubject(q) === subject)
        : [];
}

/* =====================================
   TOPIC FILTERS
===================================== */

function populateTopics() {
    const topics = [...new Set(
        getSubjectQuestions()
            .map(getQuestionTopic)
            .filter(Boolean)
    )].sort();

    ["manualTopic", "autoTopic"].forEach(id => {
        const select = $(id);
        if (!select) return;

        const previous = select.value;

        select.innerHTML = '<option value="">All Topics</option>';

        topics.forEach(topic => {
            const option = document.createElement("option");
            option.value = topic;
            option.textContent = topic;
            select.appendChild(option);
        });

        if (topics.includes(previous)) {
            select.value = previous;
        }
    });
}

/* =====================================
   QUESTION CARDS
===================================== */

function renderQuestionCard(question, index, checked = false) {
    const id = getQuestionId(question, index);

    return `
        <div class="question-card">
            <label>
                <input
                    type="checkbox"
                    class="question-choice"
                    data-question-id="${escapeHTML(id)}"
                    ${checked ? "checked" : ""}
                >

                <span>
                    <strong>Question ${index + 1}</strong>
                    <p>${escapeHTML(getQuestionText(question))}</p>

                    <div class="question-meta">
                        <span>Topic: ${escapeHTML(getQuestionTopic(question) || "No topic")}</span>
                        <span>Difficulty: ${escapeHTML(getQuestionDifficulty(question) || "Not specified")}</span>
                        <span>Marks: ${getQuestionMarks(question)}</span>
                    </div>
                </span>
            </label>
        </div>
    `;
}

/* =====================================
   FIND QUESTION
===================================== */

function findQuestion(id) {
    const index = allQuestions.findIndex((q, i) =>
        getQuestionId(q, i) === String(id)
    );

    return index >= 0 ? allQuestions[index] : null;
}

/* =====================================
   MANUAL SELECTION
===================================== */

function renderManualQuestions() {
    const container = $("manualQuestions");
    if (!container) return;

    const topic = $("manualTopic").value;

    const filtered = getSubjectQuestions().filter(q =>
        !topic || getQuestionTopic(q) === topic
    );

    if (!filtered.length) {
        container.innerHTML =
            '<p class="muted">No questions found for this subject and topic.</p>';
        return;
    }

    container.innerHTML = filtered.map(q => {
        const index = allQuestions.indexOf(q);
        const id = getQuestionId(q, index);

        return renderQuestionCard(
            q,
            index,
            selectedQuestions.some(item => item.id === id)
        );
    }).join("");

    container.querySelectorAll(".question-choice").forEach(input => {
        input.addEventListener("change", () => {
            const question = findQuestion(input.dataset.questionId);
            if (!question) return;

            if (input.checked) {
                addSelectedQuestion(question);
            } else {
                removeSelectedQuestion(input.dataset.questionId);
            }

            renderSelectedQuestions();
        });
    });
}

/* =====================================
   SELECTED QUESTIONS
===================================== */

function addSelectedQuestion(question) {
    const index = allQuestions.indexOf(question);
    const id = getQuestionId(question, index);

    if (selectedQuestions.some(q => q.id === id)) return;

    selectedQuestions.push({
        id,
        question: getQuestionText(question),
        subject: getQuestionSubject(question),
        topic: getQuestionTopic(question),
        difficulty: getQuestionDifficulty(question),
        setterId: question.setterId ?? "",
        marks: getQuestionMarks(question)
    });
}

function removeSelectedQuestion(id) {
    selectedQuestions = selectedQuestions.filter(q =>
        q.id !== String(id)
    );
}

function renderSelectedQuestions() {
    const container = $("selectedQuestions");
    if (!container) return;

    if (!selectedQuestions.length) {
        container.innerHTML =
            '<p class="muted">No questions selected yet.</p>';
    } else {
        container.innerHTML = selectedQuestions.map((q, index) => `
            <div class="question-card">
                <strong>Question ${index + 1}</strong>
                <p>${escapeHTML(q.question)}</p>

                <div class="question-meta">
                    <span>Topic: ${escapeHTML(q.topic || "No topic")}</span>
                    <span>Difficulty: ${escapeHTML(q.difficulty || "Not specified")}</span>
                    <span>Marks: ${q.marks}</span>
                </div>

                <button
                    type="button"
                    class="danger-button remove-selected"
                    data-question-id="${escapeHTML(q.id)}">
                    Remove
                </button>
            </div>
        `).join("");
    }

    const total = selectedQuestions.reduce(
        (sum, q) => sum + q.marks, 0
    );

    $("selectedCount").textContent = selectedQuestions.length;
    $("totalMarks").textContent = total;

    container.querySelectorAll(".remove-selected").forEach(button => {
        button.addEventListener("click", () => {
            removeSelectedQuestion(button.dataset.questionId);
            renderSelectedQuestions();
            renderManualQuestions();
        });
    });
}

/* =====================================
   SELECTION MODE
===================================== */

function getSelectionMode() {
    const selected = document.querySelector(
        'input[name="selectionMode"]:checked'
    );

    return selected?.value || "manual";
}

function updateSelectionMode() {
    currentSelectionMode = getSelectionMode();

    $("manualSection").classList.toggle(
        "hidden",
        currentSelectionMode !== "manual"
    );

    $("automaticSection").classList.toggle(
        "hidden",
        currentSelectionMode !== "automatic"
    );

    setMessage("autoMessage", "");
}

/* =====================================
   AUTOMATIC SELECTION
===================================== */

function selectAutomatically() {
    const questions = getSubjectQuestions();

    if (!questions.length) {
        setMessage("autoMessage", "No questions available.", "error");
        return;
    }

    const topic = $("autoTopic").value;
    const difficulty = $("autoDifficulty").value;

    const countValue = $("autoCount").value.trim();
    const marksValue = $("autoMarks").value.trim();

    const count = countValue ? Number(countValue) : null;
    const targetMarks = marksValue ? Number(marksValue) : null;

    if (count !== null && (!Number.isInteger(count) || count < 1)) {
        setMessage("autoMessage", "Enter a valid question count.", "error");
        return;
    }

    if (targetMarks !== null &&
        (!Number.isFinite(targetMarks) || targetMarks <= 0)) {
        setMessage("autoMessage", "Enter valid target marks.", "error");
        return;
    }

    if (count === null && targetMarks === null) {
        setMessage("autoMessage", "Enter question count or target marks.", "error");
        return;
    }

    let candidates = questions.filter(q =>
        (!topic || getQuestionTopic(q) === topic) &&
        (!difficulty ||
            getQuestionDifficulty(q).toLowerCase() === difficulty.toLowerCase())
    );

    if (!candidates.length) {
        setMessage("autoMessage", "No matching questions found.", "error");
        return;
    }

    candidates.sort(() => Math.random() - 0.5);

    let chosen;

    if (targetMarks !== null) {
        chosen = chooseQuestionsForMarks(candidates, targetMarks, count);

        if (!chosen) {
            setMessage(
                "autoMessage",
                "No exact marks combination found. Change your criteria.",
                "error"
            );
            return;
        }
    } else {
        chosen = candidates.slice(0, count);
    }

    if (count !== null && chosen.length !== count) {
        setMessage(
            "autoMessage",
            `Only ${chosen.length} matching questions are available.`,
            "error"
        );
        return;
    }

    selectedQuestions = [];
    chosen.forEach(addSelectedQuestion);

    renderSelectedQuestions();
    renderManualQuestions();

    const total = selectedQuestions.reduce((sum, q) => sum + q.marks, 0);

    setMessage(
        "autoMessage",
        `Generated ${selectedQuestions.length} questions with ${total} marks.`,
        "success"
    );
}

/* =====================================
   EXACT MARKS SELECTION
===================================== */

function chooseQuestionsForMarks(candidates, target, count) {
    const scale = 100;
    const targetInt = Math.round(target * scale);

    const dp = new Map();
    dp.set("0|0", []);

    for (const question of candidates) {
        const marks = Math.round(getQuestionMarks(question) * scale);
        const entries = [...dp.entries()];

        for (const [key, chosen] of entries) {
            const [usedCount, usedMarks] = key.split("|").map(Number);

            if (count !== null && usedCount >= count) continue;

            const nextCount = usedCount + 1;
            const nextMarks = usedMarks + marks;

            if (nextMarks > targetInt) continue;

            const nextKey = `${nextCount}|${nextMarks}`;

            if (!dp.has(nextKey)) {
                dp.set(nextKey, [...chosen, question]);
            }
        }
    }

    if (count !== null) {
        return dp.get(`${count}|${targetInt}`) || null;
    }

    for (const [key, chosen] of dp.entries()) {
        const [, marks] = key.split("|").map(Number);

        if (marks === targetInt && chosen.length) {
            return chosen;
        }
    }

    return null;
}

/* =====================================
   VALIDATE EXAM
===================================== */

function validateExam() {
    const title = $("examTitle").value.trim();
    const subject = $("examSubject").value;
    const duration = Number($("examDuration").value);

    if (!title) return "Enter examination name.";
    if (!subject) return "Select a subject.";

    if (!Number.isInteger(duration) || duration <= 0) {
        return "Enter a valid examination duration.";
    }

    if (!selectedQuestions.length) {
        return "Select at least one question.";
    }

    if (selectedQuestions.some(q => q.subject !== subject)) {
        return "All questions must belong to the selected subject.";
    }

    if (selectedQuestions.some(q => !Number.isFinite(q.marks) || q.marks <= 0)) {
        return "Invalid question marks found.";
    }

    return "";
}

/* =====================================
   SAVE EXAM TO FIRESTORE
===================================== */

async function saveExam() {
    setMessage("saveMessage", "");

    if (!ready || !currentUser) {
        setMessage("saveMessage", "Please wait for your data to load.", "error");
        return;
    }

    const error = validateExam();

    if (error) {
        setMessage("saveMessage", error, "error");
        return;
    }

    const button = $("saveButton");
    button.disabled = true;

    try {
        const now = new Date().toISOString();

        const existingExam = allExams.find(e =>
            String(e.id) === String(editingExamId)
        );

        const examData = {
            id: editingExamId || `exam-${crypto.randomUUID()}`,
            title: $("examTitle").value.trim(),
            subject: $("examSubject").value,
            date: $("examDate").value,
            duration: Number($("examDuration").value),
            selectionMode: currentSelectionMode,
            questions: selectedQuestions.map(q => ({ ...q })),
            totalQuestions: selectedQuestions.length,
            totalMarks: selectedQuestions.reduce((sum, q) => sum + q.marks, 0),
            createdAt: existingExam?.createdAt || now,
            updatedAt: now
        };

        await saveUserData(currentUser.uid, "exams", examData);

        const index = allExams.findIndex(e =>
            String(e.id) === String(examData.id)
        );

        if (index >= 0) {
            allExams[index] = examData;
        } else {
            allExams.push(examData);
        }

        const wasEditing = editingExamId !== null;

        resetForm();
        renderSavedExams();

        setMessage(
            "saveMessage",
            wasEditing
                ? "Examination updated successfully."
                : "Examination saved successfully.",
            "success"
        );

    } catch (error) {
        console.error("Exam save error:", error);
        setMessage(
            "saveMessage",
            "Unable to save examination paper. Check your internet connection and Firestore rules.",
            "error"
        );
    } finally {
        button.disabled = false;
    }
}

/* =====================================
   RESET FORM
===================================== */

function resetForm() {
    editingExamId = null;

    $("examTitle").value = "";
    $("examSubject").value = "";
    $("examDate").value = "";
    $("examDuration").value = "";

    $("manualTopic").value = "";
    $("autoTopic").value = "";
    $("autoDifficulty").value = "";
    $("autoCount").value = "";
    $("autoMarks").value = "";

    selectedQuestions = [];

    const radio = document.querySelector(
        'input[name="selectionMode"][value="manual"]'
    );

    if (radio) radio.checked = true;

    updateSelectionMode();
    populateTopics();
    renderManualQuestions();
    renderSelectedQuestions();

    $("saveButton").textContent = "Save Examination Paper";
    $("cancelEdit").classList.add("hidden");
}

/* =====================================
   EDIT EXAM
===================================== */

function editExam(id) {
    const exam = allExams.find(e =>
        String(e.id) === String(id)
    );

    if (!exam) return;

    editingExamId = exam.id;

    $("examTitle").value = exam.title || "";
    $("examSubject").value = exam.subject || "";
    $("examDate").value = exam.date || "";
    $("examDuration").value = exam.duration || "";

    populateTopics();

    selectedQuestions = getExamQuestions(exam).map(q => ({
        ...q,
        id: String(q.id)
    }));

    const mode = exam.selectionMode === "automatic" ? "automatic" : "manual";

    const radio = document.querySelector(
        `input[name="selectionMode"][value="${mode}"]`
    );

    if (radio) radio.checked = true;

    updateSelectionMode();
    renderManualQuestions();
    renderSelectedQuestions();

    $("saveButton").textContent = "Update Examination Paper";
    $("cancelEdit").classList.remove("hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =====================================
   DELETE EXAM FROM FIRESTORE
===================================== */

async function deleteExam(id) {
    if (!currentUser) {
        alert("Please log in first.");
        return;
    }

    if (!ready) {
        alert("Please wait for your data to load.");
        return;
    }

    if (!confirm("Delete this examination paper?")) return;

    try {
        await deleteUserData(currentUser.uid, "exams", id);

        allExams = allExams.filter(e =>
            String(e.id) !== String(id)
        );

        if (String(editingExamId) === String(id)) {
            resetForm();
        }

        renderSavedExams();

    } catch (error) {
        console.error("Exam delete error:", error);
        alert("Unable to delete examination paper.");
    }
}

/* =====================================
   PREVIEW AND PRINT
===================================== */

function previewExam(id) {
    const exam = allExams.find(e =>
        String(e.id) === String(id)
    );

    if (!exam) return;

    const questions = getExamQuestions(exam);
    const preview = window.open("", "_blank");

    if (!preview) {
        alert("Allow pop-ups to preview the paper.");
        return;
    }

    const totalMarks = questions.reduce(
        (sum, q) => sum + getQuestionMarks(q), 0
    );

    const questionHTML = questions.map((q, index) => `
        <div class="question">
            <strong>${index + 1}. ${escapeHTML(getQuestionText(q))}</strong>
            <p>(${getQuestionMarks(q)} marks)</p>
        </div>
    `).join("");

    preview.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>${escapeHTML(exam.title)}</title>
            <style>
                * { box-sizing: border-box; }
                body {
                    font-family: Arial, sans-serif;
                    max-width: 850px;
                    margin: 30px auto;
                    padding: 25px;
                    line-height: 1.6;
                    color: #111;
                }
                h1, h2 { text-align: center; }
                .details {
                    border: 1px solid #ccc;
                    padding: 15px;
                    margin: 25px 0;
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 10px;
                }
                .details p { margin: 0; }
                .question {
                    margin: 22px 0;
                    padding-bottom: 15px;
                    border-bottom: 1px solid #ddd;
                    page-break-inside: avoid;
                }
                .question p { text-align: right; }
                .total {
                    text-align: right;
                    font-weight: bold;
                    font-size: 18px;
                }
                button {
                    display: block;
                    margin: 25px auto;
                    padding: 12px 25px;
                    background: #222;
                    color: white;
                    border: none;
                    cursor: pointer;
                }
                @media print {
                    body { margin: 0; padding: 10px; }
                    button { display: none; }
                }
                @media(max-width: 600px) {
                    .details { grid-template-columns: 1fr; }
                }
            </style>
        </head>
        <body>
            <h1>${escapeHTML(exam.title)}</h1>
            <h2>Examination Paper</h2>
            <div class="details">
                <p><strong>Subject:</strong> ${escapeHTML(exam.subject)}</p>
                <p><strong>Date:</strong> ${escapeHTML(exam.date || "Not specified")}</p>
                <p><strong>Duration:</strong> ${Number(exam.duration) || 0} minutes</p>
                <p><strong>Total Questions:</strong> ${questions.length}</p>
                <p><strong>Total Marks:</strong> ${totalMarks}</p>
            </div>
            <p><strong>Instructions:</strong> Answer all questions.</p>
            ${questionHTML}
            <div class="total">Total Marks: ${totalMarks}</div>
            <button onclick="window.print()">Print Examination Paper</button>
        </body>
        </html>
    `);

    preview.document.close();
}

/* =====================================
   SAVED EXAMINATIONS
===================================== */

function renderSavedExams() {
    const container = $("savedExams");
    if (!container) return;

    if (!allExams.length) {
        container.innerHTML =
            '<p class="muted">No examination papers created yet.</p>';
        return;
    }

    container.innerHTML = allExams.map(exam => {
        const questions = getExamQuestions(exam);

        const totalMarks = questions.reduce(
            (sum, q) => sum + getQuestionMarks(q), 0
        );

        return `
            <div class="saved-exam-card">
                <div class="saved-exam-info">
                    <h3>${escapeHTML(exam.title)}</h3>
                    <p><strong>Subject:</strong> ${escapeHTML(exam.subject)}</p>
                    <p><strong>Date:</strong> ${escapeHTML(exam.date || "Not specified")}</p>
                    <p><strong>Duration:</strong> ${Number(exam.duration) || 0} minutes</p>
                    <p><strong>Questions:</strong> ${questions.length}</p>
                    <p><strong>Total Marks:</strong> ${totalMarks}</p>
                    <p><strong>Selection:</strong> ${exam.selectionMode === "automatic" ? "Automatic" : "Manual"}</p>
                </div>
                <div class="saved-exam-actions">
                    <button type="button" data-action="preview" data-id="${escapeHTML(exam.id)}">Preview</button>
                    <button type="button" data-action="edit" data-id="${escapeHTML(exam.id)}">Edit</button>
                    <button type="button" class="danger-button" data-action="delete" data-id="${escapeHTML(exam.id)}">Delete</button>
                </div>
            </div>
        `;
    }).join("");
}

/* =====================================
   EVENT LISTENERS
===================================== */

function setupEventListeners() {
    $("examSubject").addEventListener("change", () => {
        selectedQuestions = [];
        populateTopics();
        renderManualQuestions();
        renderSelectedQuestions();
        setMessage("autoMessage", "");
    });

    $("manualTopic").addEventListener("change", renderManualQuestions);

    $("autoTopic").addEventListener("change", () => {
        setMessage("autoMessage", "");
    });

    document.querySelectorAll('input[name="selectionMode"]').forEach(radio => {
        radio.addEventListener("change", updateSelectionMode);
    });

    $("generateButton").addEventListener("click", selectAutomatically);
    $("saveButton").addEventListener("click", saveExam);

    $("cancelEdit").addEventListener("click", () => {
        resetForm();
        setMessage("saveMessage", "Editing cancelled.");
    });

    $("clearSelection").addEventListener("click", () => {
        selectedQuestions = [];
        renderSelectedQuestions();
        renderManualQuestions();
        setMessage("autoMessage", "");
    });

    $("savedExams").addEventListener("click", event => {
        const button = event.target.closest("[data-action]");
        if (!button) return;

        const { id, action } = button.dataset;

        if (action === "preview") previewExam(id);
        if (action === "edit") editExam(id);
        if (action === "delete") deleteExam(id);
    });
}

/* =====================================
   INITIALIZE
===================================== */

async function initializeExams() {
    const requiredIds = [
        "examTitle",
        "examSubject",
        "examDate",
        "examDuration",
        "manualTopic",
        "autoTopic",
        "autoDifficulty",
        "autoCount",
        "autoMarks",
        "manualQuestions",
        "selectedQuestions",
        "selectedCount",
        "totalMarks",
        "manualSection",
        "automaticSection",
        "generateButton",
        "saveButton",
        "cancelEdit",
        "clearSelection",
        "savedExams"
    ];

    const missing = requiredIds.filter(id => !$(id));

    if (missing.length) {
        console.error("Missing HTML elements:", missing);
        return;
    }

    $("saveButton").disabled = true;

    setupEventListeners();

    onAuthStateChanged(auth, async function (user) {
        if (!user) {
            window.location.replace("login.html");
            return;
        }

        currentUser = user;
        ready = false;
        $("saveButton").disabled = true;

        try {
            await migrateLegacyData(
                user.uid,
                "questions",
                QUESTIONS_KEY
            );

            await migrateLegacyData(
                user.uid,
                "exams",
                EXAMS_KEY
            );

            allQuestions = await loadUserData(user.uid, "questions");
            allExams = await loadUserData(user.uid, "exams");

            loadQuestions();
            populateTopics();
            renderManualQuestions();
            renderSelectedQuestions();
            renderSavedExams();
            updateSelectionMode();

            ready = true;
            $("saveButton").disabled = false;

            console.log("GhostPaper examination data loaded from Firestore.");

        } catch (error) {
            console.error("Firestore loading error:", error);

            alert(
                "Unable to load your examination data. Check your internet connection and Firestore security rules."
            );
        }
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeExams);
} else {
    initializeExams();
}
