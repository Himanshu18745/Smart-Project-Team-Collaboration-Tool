# Smart Project & Team Collaboration Web App

A full-stack project management and collaboration tool built with the MERN stack (MongoDB, Express.js, React.js, Node.js) and Socket.IO for real-time updates.

## Features

- **Authentication System**: JWT-based login/signup with bcrypt password hashing.
- **Project Management**: Create projects, add team members.
- **Task Management**: Create tasks with title, description, deadline, priority, and assignees.
- **Kanban Board**: Drag-and-drop tasks between "To Do", "In Progress", and "Done" statuses.
- **Real-Time Collaboration**: Instant updates on the Kanban board and notifications using Socket.IO.
- **Dashboard**: Overview of all your projects and tasks.

## Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, React Router, Context API, React Beautiful DnD, Socket.IO Client.
- **Backend**: Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT, bcrypt.

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher recommended)
- MongoDB instance (local or Atlas)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Ensure your MongoDB server is running or update the `MONGO_URI` in `backend/.env`.
4. Start the backend server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```

## Deployment
- **Frontend**: Ready for deployment on Vercel. Connect your GitHub repository to Vercel and set the root directory to `frontend`.
- **Backend**: Ready for deployment on Render. Create a new Web Service, set the root directory to `backend`, and add the environment variables (`MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`).
