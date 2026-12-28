const express = require("express");
const { db } = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authMiddleware);

// Create task
router.post("/projects/:projectId/tasks", async (req, res) => {
  try {
    const { title, description, assigned_to, status, priority, due_date } = req.body;
    const projectId = req.params.projectId;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Task title required" });
    }

    const [members] = await db.query(
      "SELECT id FROM project_members WHERE project_id = ? AND user_id = ?",
      [projectId, req.user.id]
    );

    if (!members.length) {
      return res.status(403).json({ message: "You are not a project member" });
    }

    if (assigned_to) {
      const [assignee] = await db.query(
        "SELECT id FROM project_members WHERE project_id = ? AND user_id = ?",
        [projectId, assigned_to]
      );

      if (!assignee.length) {
        return res.status(400).json({ message: "Assignee must be a project member" });
      }
    }

    const [result] = await db.query(
      `INSERT INTO tasks
       (project_id, assigned_to, title, description, status, priority, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        assigned_to || null,
        title.trim(),
        description || "",
        status || "todo",
        priority || "medium",
        due_date || null
      ]
    );

    res.status(201).json({
      message: "Task created successfully",
      taskId: result.insertId
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to create task", error: error.message });
  }
});

// Get project tasks
router.get("/projects/:projectId/tasks", async (req, res) => {
  try {
    const [members] = await db.query(
      "SELECT id FROM project_members WHERE project_id = ? AND user_id = ?",
      [req.params.projectId, req.user.id]
    );

    if (!members.length) {
      return res.status(403).json({ message: "You are not a project member" });
    }

    const [tasks] = await db.query(
      `SELECT t.*, u.full_name AS assignee_name
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.project_id = ?
       ORDER BY t.created_at DESC`,
      [req.params.projectId]
    );

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
});

// Update task
router.put("/tasks/:id", async (req, res) => {
  try {
    const { title, description, status, priority, due_date, assigned_to } = req.body;

    const [tasks] = await db.query(
      `SELECT t.project_id
       FROM tasks t
       JOIN project_members pm ON t.project_id = pm.project_id
       WHERE t.id = ? AND pm.user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!tasks.length) {
      return res.status(404).json({ message: "Task not found or access denied" });
    }

    if (assigned_to) {
      const [assignee] = await db.query(
        "SELECT id FROM project_members WHERE project_id = ? AND user_id = ?",
        [tasks[0].project_id, assigned_to]
      );

      if (!assignee.length) {
        return res.status(400).json({ message: "Assignee must be a project member" });
      }
    }

    await db.query(
      `UPDATE tasks SET
       title = COALESCE(?, title),
       description = COALESCE(?, description),
       status = COALESCE(?, status),
       priority = COALESCE(?, priority),
       due_date = COALESCE(?, due_date),
       assigned_to = COALESCE(?, assigned_to)
       WHERE id = ?`,
      [
        title ?? null,
        description ?? null,
        status ?? null,
        priority ?? null,
        due_date ?? null,
        assigned_to ?? null,
        req.params.id
      ]
    );

    res.json({ message: "Task updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to update task" });
  }
});

// Delete task (project owner only)
router.delete("/tasks/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      `DELETE t FROM tasks t
       JOIN projects p ON t.project_id = p.id
       WHERE t.id = ? AND p.owner_id = ?`,
      [req.params.id, req.user.id]
    );

    if (!result.affectedRows) {
      return res.status(403).json({ message: "Only project owner can delete tasks" });
    }

    res.json({ message: "Task deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete task" });
  }
});

module.exports = router;