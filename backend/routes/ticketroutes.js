const express = require("express");
const router = express.Router();

const {
    createTicket,
    getAllTickets,
    getTicketById,
    updateTicketStatus,
    getTicketHistory
} = require("../controllers/ticketcontroller");

const verifyToken = require("../middleware/authmiddleware");

router.post("/", verifyToken, createTicket);
router.get("/", verifyToken, getAllTickets);
router.get("/:id/history", verifyToken, getTicketHistory);
router.get("/:id", verifyToken, getTicketById);
router.put("/:id/status", verifyToken, updateTicketStatus);

module.exports = router;