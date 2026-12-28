# TaskFlow – Project Management Tool

TaskFlow is a full-stack project management application that helps users organize projects, manage tasks, collaborate with team members, and communicate through task discussions.

## Features

- **User Authentication** – Secure registration and login using JWT.
- **Project Management** – Create, view, update, and delete projects.
- **Task Management** – Create tasks and manage their status and priority.
- **Kanban Workflow** – Organize tasks into To Do, In Progress, and Done.
- **Team Collaboration** – Add team members to projects.
- **Task Assignment** – Assign tasks to project members.
- **Task Discussions** – Add comments and view discussion history.
- **Database Integration** – Store application data using MySQL.

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JWT, bcryptjs |
| API Requests | Axios |
| Icons | Lucide React |
| Version Control | Git, GitHub |

## Project Structure

```text
TaskFlow/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── projectRoutes.js
│   │   ├── taskRoutes.js
│   │   └── commentRoutes.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── api.js
│   │   └── main.jsx
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

Follow these steps to run TaskFlow locally.

### 1. Clone the Repository

```bash
git clone https://github.com/Vaibhavj31/TaskFlow-Project-Management-Tool.git
cd TaskFlow-Project-Management-Tool
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference and configure your MySQL credentials and JWT secret.

### 3. Database Setup

- Start your MySQL server.
- Create a database named `taskflow_db`.
- Create the required tables for users, projects, project members, tasks, and comments.
- Configure the database credentials in `backend/.env`.

### 4. Start the Backend

```bash
npm start
```

Backend runs at:

`http://localhost:5000`

### 5. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## Application Modules

- Authentication
- Dashboard
- Project Management
- Task Management
- Team Management
- Task Assignment
- Comments and Discussions

## Future Improvements

- Real-time notifications
- WebSocket-based collaboration
- File attachments for tasks
- Advanced project analytics
- Improved role-based permissions

## Author

**Vaibhav Jain**

BTech CSE Student | Java Developer | DSA Enthusiast

GitHub: [Vaibhavj31](https://github.com/Vaibhavj31)

## Repository

[TaskFlow – Project Management Tool](https://github.com/Vaibhavj31/TaskFlow-Project-Management-Tool)

---

⭐ If you find this project useful, consider giving it a star!