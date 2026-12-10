const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";

function encryptData(data, secretKey) {
    const key = Buffer.from(secretKey, "hex");

    if (key.length !== 32) {
        throw new Error("Secret key must be 32 bytes");
    }

    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        ALGORITHM,
        key,
        iv
    );

    let encrypted = cipher.update(data, "utf8", "hex");
    encrypted += cipher.final("hex");

    const authTag = cipher.getAuthTag();

    return {
        iv: iv.toString("hex"),
        encryptedData: encrypted,
        authTag: authTag.toString("hex")
    };
}

function decryptData(encrypted, secretKey) {
    const key = Buffer.from(secretKey, "hex");

    if (key.length !== 32) {
        throw new Error("Invalid secret key");
    }

    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        key,
        Buffer.from(encrypted.iv, "hex")
    );

    decipher.setAuthTag(
        Buffer.from(encrypted.authTag, "hex")
    );

    let decrypted = decipher.update(
        encrypted.encryptedData,
        "hex",
        "utf8"
    );

    decrypted += decipher.final("utf8");

    return decrypted;
}

module.exports = {
    encryptData,
    decryptData
};