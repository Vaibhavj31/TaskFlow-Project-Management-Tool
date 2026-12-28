
const express = require("express");
const { db } = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authMiddleware);

// Create project
router.post("/", async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: "Project name required" });

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.query(
        "INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)",
        [name, description || "", req.user.id]
      );

      await connection.query(
        "INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'owner')",
        [result.insertId, req.user.id]
      );

      await connection.commit();
      res.status(201).json({ message: "Project created successfully", projectId: result.insertId });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to create project", error: error.message });
  }
});

// Get user's projects
router.get("/", async (req, res) => {
  try {
    const [projects] = await db.query(
      `SELECT p.*, pm.role FROM projects p
       JOIN project_members pm ON p.id = pm.project_id
       WHERE pm.user_id = ? ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch projects" });
  }
});

// Update project (owner only)
router.put("/:id", async (req, res) => {
  try {
    const { name, description } = req.body;
    const [result] = await db.query(
      "UPDATE projects SET name = COALESCE(?, name), description = COALESCE(?, description) WHERE id = ? AND owner_id = ?",
      [name || null, description ?? null, req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Project not found or not authorized" });
    res.json({ message: "Project updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to update project" });
  }
});

// Delete project (owner only)
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM projects WHERE id = ? AND owner_id = ?",
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Project not found or not authorized" });
    res.json({ message: "Project deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete project" });
  }
});

// Add team member by email (owner only)
router.post("/:id/members", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });

    const [projects] = await db.query(
      "SELECT id FROM projects WHERE id = ? AND owner_id = ?",
      [req.params.id, req.user.id]
    );
    if (!projects.length) return res.status(403).json({ message: "Only project owner can add members" });

    const [users] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if (!users.length) return res.status(404).json({ message: "User not found" });

    await db.query(
      "INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'member')",
      [req.params.id, users[0].id]
    );
    res.status(201).json({ message: "Team member added successfully" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "User is already a project member" });
    res.status(500).json({ message: "Failed to add team member" });
  }
});

// Get Project Members
router.get("/:id/members", async (req, res) => {
  try {
    const projectId = req.params.id;

    const [members] = await db.query(
      `SELECT u.id, u.full_name, u.email, pm.role
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = ?`,
      [projectId]
    );

    res.json(members);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch project members" });
  }
});

module.exports = router;
