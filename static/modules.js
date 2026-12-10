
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

document.addEventListener("DOMContentLoaded", function () {

    const $ = id => document.getElementById(id);

    const questionForm = $("questionForm");
    const questionTable = $("questionTable");

    const questionCount = $("questionCount");
    const matchingCount = $("matchingCount");

    const questionText = $("questionText");
    const subject = $("subject");
    const topic = $("topic");
    const difficulty = $("difficulty");
    const setterId = $("setterId");
    const marks = $("marks");

    const submitButton = $("questionSubmitButton");
    const cancelEditButton = $("cancelEditButton");

    const searchQuestion = $("searchQuestion");
    const filterTopic = $("filterTopic");
    const filterDifficulty = $("filterDifficulty");
    const filterSetter = $("filterSetter");
    const resetFiltersButton = $("resetFiltersButton");
    const noQuestionsMessage = $("noQuestionsMessage");

    const statTotalQuestions = $("statTotalQuestions");
    const statTotalSubjects = $("statTotalSubjects");
    const statTotalTopics = $("statTotalTopics");
    const statTotalSetters = $("statTotalSetters");

    const difficultyStatistics = $("difficultyStatistics");
    const subjectStatistics = $("subjectStatistics");
    const topicStatistics = $("topicStatistics");
    const setterStatistics = $("setterStatistics");

    const requiredElements = [
        questionForm, questionTable, questionCount, matchingCount,
        questionText, subject, topic, difficulty, setterId, marks,
        submitButton, cancelEditButton, searchQuestion, filterTopic,
        filterDifficulty, filterSetter, resetFiltersButton,
        noQuestionsMessage, statTotalQuestions, statTotalSubjects,
        statTotalTopics, statTotalSetters, difficultyStatistics,
        subjectStatistics, topicStatistics, setterStatistics
    ];

    if (requiredElements.some(element => !element)) {
        console.error("GhostPaper: Required HTML elements not found.");
        return;
    }

    let questions = [];
    let editingId = null;
    let currentUser = null;
    let ready = false;

    function normalizeQuestion(value) {
        return String(value || "")
            .trim()
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\s]/gu, "")
            .replace(/\s+/g, " ");
    }

    function normalizeValue(value) {
        return String(value || "").trim().toLowerCase();
    }

    function resetEditMode() {
        editingId = null;
        questionForm.reset();
        submitButton.textContent = "Add Question";
        cancelEditButton.hidden = true;
    }

    function getFilteredQuestions() {
        const keyword = normalizeValue(searchQuestion.value);
        const selectedTopic = normalizeValue(filterTopic.value);
        const selectedDifficulty = normalizeValue(filterDifficulty.value);
        const selectedSetter = normalizeValue(filterSetter.value);

        return questions.filter(q => {
            return (
                (!keyword ||
                    normalizeValue(q.question).includes(keyword)) &&
                (!selectedTopic ||
                    normalizeValue(q.topic) === selectedTopic) &&
                (!selectedDifficulty ||
                    normalizeValue(q.difficulty) === selectedDifficulty) &&
                (!selectedSetter ||
                    normalizeValue(q.setterId).includes(selectedSetter))
            );
        });
    }

    function getBreakdown(key) {
        const counts = {};

        questions.forEach(q => {
            const value = String(q[key] || "").trim() || "Unassigned";
            counts[value] = (counts[value] || 0) + 1;
        });

        return Object.entries(counts).sort(
            (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
        );
    }

    function displayBreakdown(container, entries, color) {
        container.innerHTML = "";

        if (!entries.length) {
            const empty = document.createElement("p");
            empty.className = "statistics-empty";
            empty.textContent = "No statistics available yet.";
            container.appendChild(empty);
            return;
        }

        const maximum = Math.max(...entries.map(entry => entry[1]), 1);

        entries.forEach(([name, count]) => {
            const item = document.createElement("div");
            item.className = "stat-row";

            const heading = document.createElement("div");
            heading.className = "stat-row-heading";

            const label = document.createElement("span");
            label.textContent = name;

            const number = document.createElement("strong");
            number.textContent = count;

            heading.appendChild(label);
            heading.appendChild(number);

            const track = document.createElement("div");
            track.className = "stat-bar-track";

            const bar = document.createElement("div");
            bar.className = "stat-bar";
            bar.style.width = (count / maximum * 100) + "%";
            bar.style.backgroundColor = color;

            track.appendChild(bar);
            item.appendChild(heading);
            item.appendChild(track);
            container.appendChild(item);
        });
    }

    function updateStatistics() {
        statTotalQuestions.textContent = questions.length;

        statTotalSubjects.textContent = new Set(
            questions.map(q => normalizeValue(q.subject)).filter(Boolean)
        ).size;

        statTotalTopics.textContent = new Set(
            questions.map(q => normalizeValue(q.topic)).filter(Boolean)
        ).size;

        statTotalSetters.textContent = new Set(
            questions.map(q => normalizeValue(q.setterId)).filter(Boolean)
        ).size;

        displayBreakdown(
            difficultyStatistics,
            ["Easy", "Medium", "Hard"].map(level => [
                level,
                questions.filter(q =>
                    normalizeValue(q.difficulty) === normalizeValue(level)
                ).length
            ]),
            "#2563eb"
        );

        displayBreakdown(subjectStatistics, getBreakdown("subject"), "#16a34a");
        displayBreakdown(topicStatistics, getBreakdown("topic"), "#d97706");
        displayBreakdown(setterStatistics, getBreakdown("setterId"), "#7c3aed");
    }

    function displayQuestions() {
        questionTable.innerHTML = "";

        const filtered = getFilteredQuestions();

        filtered.forEach(q => {
            const row = document.createElement("tr");

            [
                q.question,
                q.subject || "Unassigned",
                q.topic,
                q.difficulty,
                q.setterId,
                q.marks
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value ?? "";
                row.appendChild(cell);
            });

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", function () {
                editingId = q.id;

                questionText.value = q.question || "";
                subject.value = q.subject || "";
                topic.value = q.topic || "";
                difficulty.value = q.difficulty || "";
                setterId.value = q.setterId || "";
                marks.value = q.marks ?? "";

                submitButton.textContent = "Update Question";
                cancelEditButton.hidden = false;

                questionForm.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", async function () {
                if (!confirm("Are you sure you want to delete this question?")) {
                    return;
                }

                try {
                    await deleteUserData(currentUser.uid, "questions", q.id);

                    questions = questions.filter(item => item.id !== q.id);

                    if (editingId === q.id) {
                        resetEditMode();
                    }

                    displayQuestions();
                } catch (error) {
                    console.error("Delete question error:", error);
                    alert("Unable to delete question. Please try again.");
                }
            });

            actionCell.appendChild(editButton);
            actionCell.appendChild(deleteButton);
            row.appendChild(actionCell);
            questionTable.appendChild(row);
        });

        questionCount.textContent = questions.length;
        matchingCount.textContent = filtered.length;
        noQuestionsMessage.hidden = filtered.length !== 0;

        updateStatistics();
    }

    questionForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!ready || !currentUser) {
            alert("Please wait. Your questions are still loading.");
            return;
        }

        const question = {
            id: editingId || crypto.randomUUID(),
            question: questionText.value.trim(),
            subject: subject.value.trim(),
            topic: topic.value.trim(),
            difficulty: difficulty.value,
            setterId: setterId.value.trim(),
            marks: Number(marks.value)
        };

        if (
            !question.question ||
            !question.subject ||
            !question.topic ||
            !question.difficulty ||
            !question.setterId ||
            !Number.isInteger(question.marks) ||
            question.marks < 1 ||
            question.marks > 100
        ) {
            alert("Please enter valid question details.");
            return;
        }

        const duplicate = questions.some(q =>
            q.id !== editingId &&
            normalizeQuestion(q.question) === normalizeQuestion(question.question) &&
            normalizeValue(q.topic) === normalizeValue(question.topic)
        );

        if (duplicate) {
            alert("This question already exists in this topic!");
            return;
        }

        submitButton.disabled = true;

        try {
            await saveUserData(currentUser.uid, "questions", question);

            const index = questions.findIndex(q => q.id === question.id);

            if (index >= 0) {
                questions[index] = question;
            } else {
                questions.push(question);
            }

            displayQuestions();

            const wasEditing = editingId !== null;
            resetEditMode();

            alert(wasEditing
                ? "Question updated successfully!"
                : "Question added successfully!");

        } catch (error) {
            console.error("Save question error:", error);
            alert("Unable to save question. Please check your internet connection and Firestore rules.");
        } finally {
            submitButton.disabled = false;
        }
    });

    cancelEditButton.addEventListener("click", resetEditMode);

    searchQuestion.addEventListener("input", displayQuestions);
    filterTopic.addEventListener("change", displayQuestions);
    filterDifficulty.addEventListener("change", displayQuestions);
    filterSetter.addEventListener("input", displayQuestions);

    resetFiltersButton.addEventListener("click", function () {
        searchQuestion.value = "";
        filterTopic.value = "";
        filterDifficulty.value = "";
        filterSetter.value = "";
        displayQuestions();
    });

    onAuthStateChanged(auth, async function (user) {
        if (!user) {
            window.location.replace("login.html");
            return;
        }

        currentUser = user;
        ready = false;
        submitButton.disabled = true;

        try {
            await migrateLegacyData(
                user.uid,
                "questions",
                "ghostPaperQuestions"
            );

            questions = await loadUserData(user.uid, "questions");

            // Remove duplicate questions from the displayed list.
            const seen = new Set();

            questions = questions.filter(q => {
                const key =
                    normalizeQuestion(q.question) + "||" +
                    normalizeValue(q.topic);

                if (seen.has(key)) return false;

                seen.add(key);
                return true;
            });

            ready = true;
            submitButton.disabled = false;
            displayQuestions();

            console.log("GhostPaper questions loaded from Firestore.");

        } catch (error) {
            console.error("Firestore loading error:", error);
            alert("Unable to load questions from Firestore. Check your internet connection and Firestore rules.");
        }
    });

});
