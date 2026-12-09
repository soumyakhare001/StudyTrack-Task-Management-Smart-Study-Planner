# StudyTrack — Task Management & Smart Study Planner

StudyTrack is a full-stack task management and study planning application designed to help students organize their academic work, manage deadlines, plan study sessions, and track their productivity.

The application combines a task management platform with **Zen**, an integrated study scheduling system that converts pending tasks into structured study sessions based on availability, priority, deadlines, and study preferences.

## Key Features

### 1. Task Management

- Create, view, update, and delete tasks.
- Organize tasks by priority and deadline.
- Track pending, completed, overdue, and upcoming tasks.
- Search and manage tasks through an interactive dashboard.

### 2. Authentication & Account Management

- User registration and login.
- JWT-based authentication.
- Password hashing.
- Protected routes and user-specific data.
- Change password and email functionality.

### 3. Zen — Smart Study Planner

Zen helps users turn their pending tasks into an organized study schedule.

- Generates a seven-day study schedule.
- Fetches pending tasks from StudyTrack.
- Considers task priority and deadlines.
- Uses user availability and study preferences.
- Allocates study sessions into available time slots.
- Supports daily study goals, preferred session durations, and breaks.
- Carries forward unfinished session time when a session is completed.
- Identifies tasks that could not be scheduled.

### 4. Productivity Analytics

- Track completed study sessions.
- Monitor total study duration.
- View completion rates and study streaks.
- Analyze weekly study activity.

### 5. Admin Panel

- Dedicated admin login.
- Admin dashboard.
- User management functionality.
- Protected admin routes using middleware.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Tailwind CSS, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Routing | React Router |
| Scheduling | JavaScript-based scheduling logic |
| Version Control | Git, GitHub |

## Project Structure

```text
task-management-system/
│
├── client/                         # Main StudyTrack frontend
│   └── src/
│       ├── components/
│       │   └── admin/
│       ├── pages/
│       │   └── admin/
│       └── App.jsx
│
├── server/                         # Backend application
│   ├── Config/
│   ├── controller/
│   │   ├── AdminController/
│   │   ├── TaskController/
│   │   ├── UserController/
│   │   └── ZenController/
│   ├── middleware/
│   ├── models/
│   ├── Routers/
│   ├── scripts/
│   ├── services/
│   ├── index.js
│   ├── package.json
│   └── package-lock.json
│
├── zen-client/                     # Zen frontend
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── services/
│       ├── App.css
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB database
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/soumyakhare001/task-management-system.git

cd task-management-system
```

### 2. Install Dependencies

Install backend dependencies:

```bash
cd server
npm install
```

Install StudyTrack frontend dependencies:

```bash
cd ../client
npm install
```

Install Zen frontend dependencies:

```bash
cd ../zen-client
npm install
```

### 3. Configure Environment Variables

Create the required `.env` files based on the environment variables used by the backend and frontend configuration.

Example backend configuration:

```env
PORT=your_port
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Use the exact variable names required by your implementation. Add any frontend API URL variables required by your Vite configuration.

**Important:** Never commit `.env` files, database credentials, or authentication secrets.

### 4. Run the Application

Start the backend:

```bash
cd server
npm run dev
```

Start the StudyTrack frontend in a separate terminal:

```bash
cd client
npm run dev
```

Start the Zen frontend in another terminal:

```bash
cd zen-client
npm run dev
```

Use the scripts configured in each directory's `package.json`. Open the local URLs provided by the development servers.

## Core Engineering Highlights

- Designed and integrated RESTful APIs for task and user management.
- Implemented JWT-based authentication and protected routes.
- Built a scheduling workflow that allocates study sessions using task priority, deadlines, and user availability.
- Implemented adaptive carry-forward logic for unfinished study sessions.
- Developed productivity analytics based on study session activity.
- Organized backend functionality using modular controllers, middleware, models, and services.
- Separated frontend, backend, and study planner responsibilities into organized application modules.

## Future Improvements

- Expand automated testing for APIs and scheduling logic.
- Improve scheduling optimization and edge-case handling.
- Add more detailed productivity insights.
- Improve deployment and application monitoring.

## Author

**Soumya Khare**

MCA Student | Aspiring Software Engineer

- **GitHub:** [soumyakhare001](https://github.com/soumyakhare001)
- **LinkedIn:** [Connect on LinkedIn](https://www.linkedin.com/soumyakhare-4a1b2c)

---

*Built with dedication to make academic task management and study planning more organized.*


Built with 💜 to make academic task management simpler.
