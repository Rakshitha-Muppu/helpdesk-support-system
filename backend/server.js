
const express = require("express");
require("dotenv").config({ override: true });

const pool = require("./config/db");
const authRoutes = require("./routes/authroutes");
const verifyToken = require("./middleware/authmiddleware");
const ticketRoutes = require("./routes/ticketroutes");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/tickets", ticketRoutes);

app.get("/", (req, res) => {
    res.send("Helpdesk Support System API is Running");
});

app.get("/test-route", (req, res) => {
    res.send("Route is working");
});

app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({
            message: "Database connected successfully",
            time: result.rows[0].now
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

app.get("/api/protected", verifyToken, (req, res) => {
    res.json({
        message: "Access granted",
        user: req.user
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
