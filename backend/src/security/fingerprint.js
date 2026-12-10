const crypto = require("crypto");

// Generate SHA-256 fingerprint
function generateFingerprint(content) {

    const hash = crypto
        .createHash("sha256")
        .update(content, "utf8")
        .digest("hex");

    return hash;
}

// Verify document integrity
function verifyFingerprint(content, originalHash) {

    if (
        typeof originalHash !== "string" ||
        !/^[a-f0-9]{64}$/i.test(originalHash)
    ) {
        return false;
    }

    const newHash = generateFingerprint(content);

    return crypto.timingSafeEqual(
        Buffer.from(newHash, "hex"),
        Buffer.from(originalHash, "hex")
    );
}

module.exports = {
    generateFingerprint,
    verifyFingerprint
};
