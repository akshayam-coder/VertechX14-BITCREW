
import { db } from "./firebase.js";

import {
    collection,
    doc,
    getDocs,
    setDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

export async function loadUserData(uid, collectionName) {
    const dataRef = collection(db, "users", uid, collectionName);
    const snapshot = await getDocs(dataRef);

    return snapshot.docs.map(document => ({
        ...document.data(),
        id: document.id
    }));
}

export async function saveUserData(uid, collectionName, item) {
    if (!item.id) {
        throw new Error("A document ID is required.");
    }

    const documentRef = doc(
        db, "users", uid, collectionName, String(item.id)
    );

    await setDoc(documentRef, item);
}

export async function deleteUserData(uid, collectionName, id) {
    const documentRef = doc(
        db, "users", uid, collectionName, String(id)
    );

    await deleteDoc(documentRef);
}

export async function migrateLegacyData(uid, collectionName, storageKey) {
    // One migration per collection on this browser.
    const markerKey = `ghostPaper_${collectionName}_legacy_migrated`;

    if (localStorage.getItem(markerKey) === "done") {
        return;
    }

    const existingData = await loadUserData(uid, collectionName);

    if (existingData.length === 0) {
        let oldData = [];

        try {
            oldData = JSON.parse(localStorage.getItem(storageKey) || "[]");

            if (!Array.isArray(oldData)) {
                oldData = [];
            }
        } catch (error) {
            console.error("Could not read old browser data:", error);
        }

        for (const item of oldData) {
            const id = String(
                item.id || `${collectionName}-${crypto.randomUUID()}`
            );

            await saveUserData(uid, collectionName, {
                ...item,
                id
            });
        }
    }

    // Keep old localStorage data as a backup.
    localStorage.setItem(markerKey, "done");
}
