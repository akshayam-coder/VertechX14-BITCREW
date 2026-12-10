const express = require("express");

const router = express.Router();

const {
    uploadDocument,
    verifyDocument
} = require("../controllers/documentController");

// Upload document
router.post("/upload", uploadDocument);

// Verify document integrity
router.post("/verify", verifyDocument);

module.exports = router;