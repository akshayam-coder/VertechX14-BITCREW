const crypto = require("crypto");

const {
    generateFingerprint,
    verifyFingerprint
} = require("../security/fingerprint");

// Store documents temporarily
const documents = {};

// Upload document
const uploadDocument = (req, res) => {
    try {
        const { content, filename } = req.body;

        if (!content) {
            return res.status(400).json({
                success: false,
                message: "Document content is required"
            });
        }

        const documentId = crypto.randomUUID();

        const fingerprint = generateFingerprint(content);

        documents[documentId] = {
            filename: filename || "document.txt",
            content,
            fingerprint
        };

        return res.status(201).json({
            success: true,
            message: "Document uploaded successfully",
            documentId,
            fingerprint
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Verify document
const verifyDocument = (req, res) => {
    try {
        const { documentId, content } = req.body;

        const document = documents[documentId];

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        const isValid = verifyFingerprint(
            content,
            document.fingerprint
        );

        return res.status(200).json({
            success: true,
            documentId,
            isValid,
            tampered: !isValid,
            message: isValid
                ? "Document integrity verified"
                : "Document tampering detected"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    uploadDocument,
    verifyDocument
};