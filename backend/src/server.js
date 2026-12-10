const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import document routes
const documentRoutes = require("./routes/documentRoutes");

// Test route
app.get("/", (req, res) => {
    res.json({
        message: "Ghost Paper Backend is Running!",
        status: "Success"
    });
});

// Document routes
app.use("/api/documents", documentRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT,"0.0.0.0",() => {
    console.log(`Ghost Paper server running on port ${PORT}`);
});
