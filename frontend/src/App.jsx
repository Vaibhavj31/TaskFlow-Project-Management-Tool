
import { useState, useEffect } from "react";
import {
  LayoutDashboard, Plus, FolderKanban, CheckCircle,
  Clock, Circle, LogOut, CalendarDays, Trash2,
  Menu, X, ListTodo, Users, MessageCircle, Send
} from "lucide-react";
import API from "./api";
import "./App.css";

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("taskflowUser");
    return saved ? JSON.parse(saved) : null;
  });

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [comments, setComments] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);

  const [showProjectForm, setShowProjectForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showComments, setShowComments] = useState(false);

  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [newComment, setNewComment] = useState("");

  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "todo",
    due_date: "",
    assigned_to: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [message, setMessage] = useState("");
  const [authForm, setAuthForm] = useState({
    full_name: "",
    email: "",
    password: ""
  });

  useEffect(() => {
    if (user) fetchProjects();
  }, [user]);

  useEffect(() => {
    if (selectedProject) {
      fetchTasks(selectedProject.id);
      fetchMembers(selectedProject.id);
    } else {
      setTasks([]);
      setMembers([]);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await API.get("/projects");
      setProjects(response.data);

      if (response.data.length > 0) {
        setSelectedProject(current => {
          if (current) {
            return response.data.find(p => p.id === current.id) || response.data[0];
          }
          return response.data[0];
        });
      } else {
        setSelectedProject(null);
        setTasks([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load projects");
    }
  };

  const fetchTasks = async (projectId) => {
    try {
      const response = await API.get(`/projects/${projectId}/tasks`);
      setTasks(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load tasks");
    }
  };

  const fetchMembers = async (projectId) => {
    try {
      const response = await API.get(`/projects/${projectId}/members`);
      setMembers(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load team members");
    }
  };

  const fetchComments = async (taskId) => {
    try {
      const response = await API.get(`/tasks/${taskId}/comments`);
      setComments(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load comments");
    }
  };

  const createProject = async (e) => {
    e.preventDefault();
    if (!projectName.trim()) return;

    setLoading(true);
    setError("");

    try {
      const response = await API.post("/projects", {
        name: projectName,
        description: projectDescription
      });

      const newProject = {
        id: response.data.projectId,
        name: projectName,
        description: projectDescription,
        owner_id: user.id,
        role: "owner"
      };

      setProjectName("");
      setProjectDescription("");
      setShowProjectForm(false);
      await fetchProjects();
      setSelectedProject(newProject);
    } catch (err) {
      setError(err.response?.data?.message || "Project creation failed");
    } finally {
      setLoading(false);
    }
  };

  const createTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim() || !selectedProject) return;

    setLoading(true);
    setError("");

    try {
      await API.post(`/projects/${selectedProject.id}/tasks`, {
        ...taskForm,
        assigned_to: taskForm.assigned_to ? Number(taskForm.assigned_to) : null,
        due_date: taskForm.due_date || null
      });

      setTaskForm({
        title: "",
        description: "",
        priority: "medium",
        status: "todo",
        due_date: "",
        assigned_to: ""
      });

      setShowTaskForm(false);
      await fetchTasks(selectedProject.id);
    } catch (err) {
      setError(err.response?.data?.message || "Task creation failed");
    } finally {
      setLoading(false);
    }
  };

  const addMember = async (e) => {
    e.preventDefault();
    if (!memberEmail.trim() || !selectedProject) return;

    setLoading(true);
    setError("");

    try {
      await API.post(`/projects/${selectedProject.id}/members`, {
        email: memberEmail.trim()
      });

      setMemberEmail("");
      await fetchMembers(selectedProject.id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not add team member");
    } finally {
      setLoading(false);
    }
  };

  const openComments = async (task) => {
    setSelectedTask(task);
    setNewComment("");
    setComments([]);
    setShowComments(true);
    await fetchComments(task.id);
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedTask) return;

    setLoading(true);
    setError("");

    try {
      await API.post(`/tasks/${selectedTask.id}/comments`, {
        comment: newComment.trim()
      });

      setNewComment("");
      await fetchComments(selectedTask.id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not post comment");
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId, status) => {
    try {
      await API.put(`/tasks/${taskId}`, { status });
      await fetchTasks(selectedProject.id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update task");
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;

    try {
      await API.delete(`/tasks/${taskId}`);
      await fetchTasks(selectedProject.id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete task");
    }
  };

  const deleteProject = async () => {
    if (!selectedProject) return;
    if (!window.confirm("Delete this project and all its tasks?")) return;

    try {
      await API.delete(`/projects/${selectedProject.id}`);
      setSelectedProject(null);
      setTasks([]);
      setMembers([]);
      await fetchProjects();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete project");
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      if (isLogin) {
        const response = await API.post("/auth/login", {
          email: authForm.email,
          password: authForm.password
        });
        localStorage.setItem("taskflowToken", response.data.token);
        localStorage.setItem("taskflowUser", JSON.stringify(response.data.user));
        setUser(response.data.user);
      } else {
        await API.post("/auth/register", authForm);
        setMessage("Registration successful! Please login.");
        setIsLogin(true);
        setAuthForm({ full_name: "", email: "", password: "" });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("taskflowToken");
    localStorage.removeItem("taskflowUser");
    setUser(null);
    setProjects([]);
    setTasks([]);
    setMembers([]);
    setSelectedProject(null);
  };

  const columns = [
    { id: "todo", title: "To Do", icon: Circle },
    { id: "in_progress", title: "In Progress", icon: Clock },
    { id: "done", title: "Completed", icon: CheckCircle }
  ];

  if (!user) {
    return (
      <div className="auth-page">
        <section className="auth-left">
          <div className="brand">
            <div className="brand-icon"><LayoutDashboard size={25} /></div>
            <span>TaskFlow</span>
          </div>
          <div className="hero-content">
            <span className="eyebrow">WORK SMARTER. ACHIEVE MORE.</span>
            <h1>Bring your team's<br /><span>best work</span> together.</h1>
            <p>Plan projects, organize tasks, and collaborate with your team — all in one simple workspace.</p>
            <div className="feature-list">
              <div><CheckCircle size={19} /> Organize projects effortlessly</div>
              <div><CheckCircle size={19} /> Track every task and deadline</div>
              <div><CheckCircle size={19} /> Collaborate with your team</div>
            </div>
          </div>
          <div className="left-footer">© 2026 TaskFlow. Built for better teamwork.</div>
        </section>
        <section className="auth-right">
          <div className="auth-card">
            <div className="auth-heading">
              <span className="eyebrow">WELCOME TO TASKFLOW</span>
              <h2>{isLogin ? "Sign in to your account" : "Create your account"}</h2>
              <p>{isLogin ? "Welcome back! Enter your details." : "Join TaskFlow and manage your projects."}</p>
            </div>
            <div className="auth-tabs">
              <button type="button" className={isLogin ? "active" : ""} onClick={() => { setIsLogin(true); setError(""); setMessage(""); }}>Login</button>
              <button type="button" className={!isLogin ? "active" : ""} onClick={() => { setIsLogin(false); setError(""); setMessage(""); }}>Register</button>
            </div>
            {message && <p className="auth-success">{message}</p>}
            {error && <p className="auth-error">{error}</p>}
            <form onSubmit={handleAuth}>
              {!isLogin && (
                <>
                  <label>Full Name</label>
                  <input
                    value={authForm.full_name}
                    onChange={e => setAuthForm({ ...authForm, full_name: e.target.value })}
                    placeholder="Enter your full name"
                    required
                  />
                </>
              )}
              <label>Email Address</label>
              <input
                type="email"
                value={authForm.email}
                onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
                placeholder="Enter your email"
                required
              />
              <label>Password</label>
              <input
                type="password"
                value={authForm.password}
                onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                placeholder="Enter your password"
                required
              />
              <button className="primary-btn" disabled={loading}>
                {loading ? "Please wait..." : isLogin ? "Login" : "Create Account"}
              </button>
            </form>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="dashboard-brand">
          <div className="brand-icon"><LayoutDashboard size={24} /></div>
          <span>TaskFlow</span>
          <button className="mobile-close" onClick={() => setSidebarOpen(false)}><X /></button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <button className="nav-item active">
          <LayoutDashboard size={19} /> Dashboard
        </button>
        <button className="nav-item">
          <FolderKanban size={19} /> My Projects
        </button>
        <button className="nav-item">
          <ListTodo size={19} /> My Tasks
        </button>

        <div className="sidebar-label project-label">
          PROJECTS
          <button onClick={() => setShowProjectForm(true)}><Plus size={17} /></button>
        </div>

        <div className="sidebar-projects">
          {projects.map(project => (
            <button
              key={project.id}
              className={`project-nav ${selectedProject?.id === project.id ? "selected" : ""}`}
              onClick={() => {
                setSelectedProject(project);
                setSidebarOpen(false);
              }}
            >
              <span className="project-dot"></span>
              {project.name}
            </button>
          ))}
          {projects.length === 0 && <p className="empty-sidebar">No projects yet</p>}
        </div>

        <div className="sidebar-bottom">
          <div className="user-mini">
            <div className="avatar">{(user.full_name || user.email || "U")[0].toUpperCase()}</div>
            <div className="user-mini-info">
              <strong>{user.full_name || "User"}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}><LogOut size={18} /> Logout</button>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      <main className="dashboard-main">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setSidebarOpen(true)}><Menu /></button>
          <div>
            <span className="topbar-subtitle">YOUR WORKSPACE</span>
            <h2>Dashboard</h2>
          </div>
          <div className="topbar-user">
            <span>Welcome, {user.full_name || "User"}</span>
            <div className="avatar">{(user.full_name || user.email || "U")[0].toUpperCase()}</div>
          </div>
        </header>

        <div className="dashboard-content">
          {error && (
            <div className="dashboard-alert">
              {error}
              <button onClick={() => setError("")}><X size={16} /></button>
            </div>
          )}

          <div className="welcome-banner">
            <div>
              <span className="eyebrow">YOUR PRODUCTIVITY HUB</span>
              <h1>Good to see you, {user.full_name?.split(" ")[0] || "there"}! 👋</h1>
              <p>Let's make today productive. Here's what's happening with your projects.</p>
            </div>
            <div className="banner-icon"><LayoutDashboard size={65} /></div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon purple"><FolderKanban /></div>
              <div><span>Total Projects</span><h2>{projects.length}</h2></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon blue"><ListTodo /></div>
              <div><span>Total Tasks</span><h2>{tasks.length}</h2></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon orange"><Clock /></div>
              <div><span>In Progress</span><h2>{tasks.filter(t => t.status === "in_progress").length}</h2></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green"><CheckCircle /></div>
              <div><span>Completed</span><h2>{tasks.filter(t => t.status === "done").length}</h2></div>
            </div>
          </div>

          <div className="section-heading">
            <div>
              <span className="eyebrow">PROJECT OVERVIEW</span>
              <h2>{selectedProject ? selectedProject.name : "Your Projects"}</h2>
            </div>
            <button className="add-project-btn" onClick={() => setShowProjectForm(true)}>
              <Plus size={18} /> New Project
            </button>
          </div>

          {projects.length > 0 && (
            <div className="project-strip">
              {projects.map(project => (
                <button
                  key={project.id}
                  className={`project-chip ${selectedProject?.id === project.id ? "active" : ""}`}
                  onClick={() => setSelectedProject(project)}
                >
                  <FolderKanban size={16} /> {project.name}
                </button>
              ))}
            </div>
          )}

          {!selectedProject ? (
            <div className="empty-projects">
              <div className="empty-icon"><FolderKanban size={35} /></div>
              <h3>No projects yet</h3>
              <p>Create your first project and start organizing your team's work.</p>
              <button className="add-project-btn" onClick={() => setShowProjectForm(true)}>
                <Plus size={18} /> Create First Project
              </button>
            </div>
          ) : (
            <>
              <div className="board-heading">
                <div>
                  <h3>Project Task Board</h3>
                  <p>{selectedProject.description || "Manage and track your project tasks."}</p>
                </div>
                <div className="board-actions">
                  <button className="team-btn" onClick={() => setShowMembers(true)}>
                    <Users size={16} /> Team ({members.length})
                  </button>
                  {Number(selectedProject.owner_id) === Number(user.id) && (
                    <button className="delete-project-btn" onClick={deleteProject}>
                      <Trash2 size={16} /> Delete Project
                    </button>
                  )}
                  <button className="add-task-btn" onClick={() => setShowTaskForm(true)}>
                    <Plus size={18} /> Add Task
                  </button>
                </div>
              </div>

              <div className="task-board">
                {columns.map(column => {
                  const Icon = column.icon;
                  const columnTasks = tasks.filter(task => task.status === column.id);

                  return (
                    <div className="task-column" key={column.id}>
                      <div className="column-heading">
                        <div><Icon size={18} /><h3>{column.title}</h3></div>
                        <span>{columnTasks.length}</span>
                      </div>

                      <div className="column-tasks">
                        {columnTasks.map(task => (
                          <div className="task-card" key={task.id}>
                            <div className="task-card-top">
                              <span className={`priority ${task.priority}`}>{task.priority}</span>
                              <button onClick={() => deleteTask(task.id)} title="Delete task"><Trash2 size={16} /></button>
                            </div>
                            <h4>{task.title}</h4>
                            <p>{task.description || "No description provided."}</p>
                            <div className="task-card-meta">
                              <span><Users size={14} /> {task.assignee_name || "Unassigned"}</span>
                              {task.due_date && <span><CalendarDays size={14} /> {String(task.due_date).slice(0, 10)}</span>}
                            </div>
                            <div className="task-card-actions">
                              <select
                                value={task.status}
                                onChange={e => updateTaskStatus(task.id, e.target.value)}
                                aria-label="Change task status"
                              >
                                <option value="todo">To Do</option>
                                <option value="in_progress">In Progress</option>
                                <option value="done">Completed</option>
                              </select>
                              <button className="comment-btn" onClick={() => openComments(task)}>
                                <MessageCircle size={15} /> Comments
                              </button>
                            </div>
                          </div>
                        ))}
                        {columnTasks.length === 0 && <div className="empty-column">No tasks here yet</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      {showProjectForm && (
        <div className="modal-backdrop" onClick={() => setShowProjectForm(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div><h2>Create New Project</h2><p>Set up a new team workspace.</p></div>
              <button onClick={() => setShowProjectForm(false)}><X /></button>
            </div>
            <form onSubmit={createProject}>
              <label>Project Name</label>
              <input value={projectName} onChange={e => setProjectName(e.target.value)} placeholder="e.g. Website Redesign" required />
              <label>Description</label>
              <textarea value={projectDescription} onChange={e => setProjectDescription(e.target.value)} placeholder="What is this project about?" rows="3" />
              <button className="add-task-btn modal-submit" disabled={loading}>{loading ? "Creating..." : "Create Project"}</button>
            </form>
          </div>
        </div>
      )}

      {showTaskForm && (
        <div className="modal-backdrop" onClick={() => setShowTaskForm(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div><h2>Create New Task</h2><p>Add a task to {selectedProject?.name}.</p></div>
              <button onClick={() => setShowTaskForm(false)}><X /></button>
            </div>
            <form onSubmit={createTask}>
              <label>Task Title</label>
              <input value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="Enter task title" required />
              <label>Description</label>
              <textarea value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} placeholder="Describe this task" rows="3" />
              <div className="modal-form-row">
                <div>
                  <label>Priority</label>
                  <select value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label>Status</label>
                  <select value={taskForm.status} onChange={e => setTaskForm({ ...taskForm, status: e.target.value })}>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Completed</option>
                  </select>
                </div>
              </div>
              <label>Due Date</label>
              <input type="date" value={taskForm.due_date} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })} />
              <label>Assign To</label>
              <select value={taskForm.assigned_to} onChange={e => setTaskForm({ ...taskForm, assigned_to: e.target.value })}>
                <option value="">Unassigned</option>
                {members.map(member => (
                  <option key={member.id} value={member.id}>
                    {member.full_name} ({member.email})
                  </option>
                ))}
              </select>
              <button className="add-task-btn modal-submit" disabled={loading}>{loading ? "Creating..." : "Create Task"}</button>
            </form>
          </div>
        </div>
      )}

      {showMembers && (
        <div className="modal-backdrop" onClick={() => setShowMembers(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div><h2>Project Team</h2><p>Manage members of {selectedProject?.name}.</p></div>
              <button onClick={() => setShowMembers(false)}><X /></button>
            </div>

            {Number(selectedProject?.owner_id) === Number(user.id) && (
              <form onSubmit={addMember} className="member-form">
                <label>Add Member by Email</label>
                <div className="inline-form">
                  <input
                    type="email"
                    value={memberEmail}
                    onChange={e => setMemberEmail(e.target.value)}
                    placeholder="Enter registered user's email"
                    required
                  />
                  <button className="add-task-btn" disabled={loading}>
                    <Plus size={17} /> Add
                  </button>
                </div>
              </form>
            )}

            <div className="member-list">
              {members.map(member => (
                <div className="member-item" key={member.id}>
                  <div className="avatar">{(member.full_name || member.email)[0].toUpperCase()}</div>
                  <div>
                    <strong>{member.full_name}</strong>
                    <span>{member.email}</span>
                  </div>
                  <span className="member-role">{member.role}</span>
                </div>
              ))}
              {members.length === 0 && <p className="empty-column">No team members found.</p>}
            </div>
          </div>
        </div>
      )}

      {showComments && (
        <div className="modal-backdrop" onClick={() => setShowComments(false)}>
          <div className="modal-card comments-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Task Discussion</h2>
                <p>{selectedTask?.title}</p>
              </div>
              <button onClick={() => setShowComments(false)}><X /></button>
            </div>

            <div className="comments-list">
              {comments.map(comment => (
                <div className="comment-item" key={comment.id}>
                  <div className="avatar">{(comment.full_name || comment.email || "U")[0].toUpperCase()}</div>
                  <div className="comment-content">
                    <strong>{comment.full_name || comment.email}</strong>
                    <p>{comment.comment}</p>
                    <span>{comment.created_at ? new Date(comment.created_at).toLocaleString() : ""}</span>
                  </div>
                </div>
              ))}
              {comments.length === 0 && <p className="empty-column">No comments yet. Start the discussion!</p>}
            </div>

            <form onSubmit={addComment} className="comment-form">
              <input
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                required
              />
              <button className="add-task-btn" disabled={loading || !newComment.trim()}>
                <Send size={17} /> Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
