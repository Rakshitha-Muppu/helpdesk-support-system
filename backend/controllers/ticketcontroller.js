
const pool = require("../config/db");

const createTicket = async (req, res) => {
    try {
        const { title, description, category, priority } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                message: "Title and description are required"
            });
        }

        const result = await pool.query(
            `INSERT INTO tickets
            (title, description, category, priority, created_by)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *`,
            [
                title,
                description,
                category,
                priority || "medium",
                req.user.id
            ]
        );

        res.status(201).json({
            message: "Ticket created successfully",
            ticket: result.rows[0]
        });

    } catch (error) {
        console.error("Create Ticket Error:", error.message);

        res.status(500).json({
            message: "Server error while creating ticket"
        });
    }
};

const getAllTickets = async (req, res) => {
    try {
        let result;

        if (req.user.role === "admin" || req.user.role === "support") {
            result = await pool.query(
                "SELECT * FROM tickets ORDER BY created_at DESC"
            );
        } else {
            result = await pool.query(
                "SELECT * FROM tickets WHERE created_by = $1 ORDER BY created_at DESC",
                [req.user.id]
            );
        }

        res.status(200).json({
            message: "Tickets fetched successfully",
            tickets: result.rows
        });

    } catch (error) {
        console.error("Get Tickets Error:", error.message);

        res.status(500).json({
            message: "Server error while fetching tickets"
        });
    }
};

const getTicketById = async (req, res) => {
    try {
        const ticketId = req.params.id;

        let result;

        if (req.user.role === "admin" || req.user.role === "support") {
            result = await pool.query(
                "SELECT * FROM tickets WHERE id = $1",
                [ticketId]
            );
        } else {
            result = await pool.query(
                "SELECT * FROM tickets WHERE id = $1 AND created_by = $2",
                [ticketId, req.user.id]
            );
        }

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        res.status(200).json({
            message: "Ticket fetched successfully",
            ticket: result.rows[0]
        });

    } catch (error) {
        console.error("Get Ticket Error:", error.message);

        res.status(500).json({
            message: "Server error while fetching ticket"
        });
    }
};

const updateTicketStatus = async (req, res) => {
    try {
        const ticketId = req.params.id;
        const { status, remarks } = req.body;

        const allowedStatuses = [
            "open",
            "in_progress",
            "pending",
            "resolved",
            "closed"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid ticket status"
            });
        }

        const result = await pool.query(
            "SELECT * FROM tickets WHERE id = $1",
            [ticketId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        const ticket = result.rows[0];

        if (
            req.user.role !== "admin" &&
            req.user.role !== "support"
        ) {
            return res.status(403).json({
                message: "Only support staff or admin can update ticket status"
            });
        }

        const updatedTicket = await pool.query(
            `UPDATE tickets
             SET status = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [status, ticketId]
        );

        await pool.query(
            `INSERT INTO ticket_history
             (ticket_id, changed_by, old_status, new_status, remarks)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                ticketId,
                req.user.id,
                ticket.status,
                status,
                remarks || null
            ]
        );

        res.status(200).json({
            message: "Ticket status updated successfully",
            ticket: updatedTicket.rows[0]
        });

    } catch (error) {
        console.error("Update Ticket Status Error:", error.message);

        res.status(500).json({
            message: "Server error while updating ticket status"
        });
    }
};

const getTicketHistory = async (req, res) => {
    try {
        const ticketId = req.params.id;

        const ticket = await pool.query(
            "SELECT * FROM tickets WHERE id = $1",
            [ticketId]
        );

        if (ticket.rows.length === 0) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        if (
            req.user.role !== "admin" &&
            req.user.role !== "support" &&
            ticket.rows[0].created_by !== req.user.id
        ) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const result = await pool.query(
            `SELECT * FROM ticket_history
             WHERE ticket_id = $1
             ORDER BY changed_at DESC`,
            [ticketId]
        );

        res.status(200).json({
            message: "Ticket history fetched successfully",
            history: result.rows
        });

    } catch (error) {
        console.error("Get Ticket History Error:", error.message);

        res.status(500).json({
            message: "Server error while fetching ticket history"
        });
    }
};

module.exports = {
    createTicket,
    getAllTickets,
    getTicketById,
    updateTicketStatus,
    getTicketHistory
};