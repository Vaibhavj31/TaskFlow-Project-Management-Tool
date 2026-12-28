const express = require("express");
const { db } = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authMiddleware);

// Get task comments
router.get("/tasks/:taskId/comments", async (req, res) => {
  try {
    const [comments] = await db.query(
      `SELECT c.*, u.full_name, u.email
       FROM comments c
       JOIN users u ON c.user_id = u.id
       JOIN tasks t ON c.task_id = t.id
       JOIN project_members pm ON t.project_id = pm.project_id
       WHERE c.task_id = ? AND pm.user_id = ?
       ORDER BY c.created_at ASC`,
      [req.params.taskId, req.user.id]
    );

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch comments" });
  }
});

// Add comment
router.post("/tasks/:taskId/comments", async (req, res) => {
  try {
    const { comment } = req.body;

    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    const [tasks] = await db.query(
      `SELECT t.id
       FROM tasks t
       JOIN project_members pm ON t.project_id = pm.project_id
       WHERE t.id = ? AND pm.user_id = ?`,
      [req.params.taskId, req.user.id]
    );

    if (!tasks.length) {
      return res.status(403).json({ message: "You cannot comment on this task" });
    }

    const [result] = await db.query(
      "INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)",
      [req.params.taskId, req.user.id, comment.trim()]
    );

    res.status(201).json({
      message: "Comment added successfully",
      commentId: result.insertId
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to add comment" });
  }
});

// Delete own comment
router.delete("/comments/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM comments WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Comment not found or not yours" });
    }

    res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete comment" });
  }
});

module.exports = router;