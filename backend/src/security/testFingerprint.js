const {
    generateFingerprint,
    verifyFingerprint
} = require("./fingerprint");

// Sample document
const documentContent = "Ghost Paper test document";

// Generate fingerprint
const fingerprint = generateFingerprint(documentContent);

console.log("Generated Fingerprint:", fingerprint);

// Verify original document
const isValid = verifyFingerprint(documentContent, fingerprint);

console.log("Original Document Valid:", isValid);

// Test modified document
const modifiedContent = "Ghost Paper modified document";

const isTampered = verifyFingerprint(modifiedContent, fingerprint);

console.log("Modified Document Valid:", isTampered);