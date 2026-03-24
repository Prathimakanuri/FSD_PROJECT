# Smart Expense Split & Tracker

A full-stack web application for managing group expenses with smart splitting and balance tracking.

## Features

- User registration and login with JWT authentication
- Create and manage groups
- Add expenses with categories
- Equal split among group members
- View balances and who owes whom
- Modern, responsive UI

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JWT

## Setup Instructions

### Prerequisites

- Node.js installed
- MongoDB running locally (or update MONGODB_URI in .env)

### Backend Setup

1. Navigate to the backend directory:

   ```
   cd backend
   ```

2. Install dependencies:

   ```
   npm install
   ```

3. Update `.env` file with your MongoDB URI and JWT secret.

4. Start the server:
   ```
   node server.js
   ```

The backend will run on http://localhost:5000

### Frontend

Open `frontend/index.html` in your browser to start using the application.

## API Endpoints

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/groups/create-group` - Create a new group
- `GET /api/groups/groups` - Get user's groups
- `POST /api/expenses/add-expense` - Add an expense
- `GET /api/expenses/balances/:groupId` - Get balances for a group

## Usage

1. Register a new account or login
2. Create a group and add members
3. Add expenses to the group
4. View balances on the group page

## File Structure

```
/
├── frontend/
│   ├── index.html          # Login page
│   ├── register.html       # Registration page
│   ├── dashboard.html      # User dashboard
│   ├── group.html          # Group details
│   ├── add-expense.html    # Add expense form
│   └── styles.css          # Stylesheet
└── backend/
    ├── server.js           # Main server file
    ├── models/             # MongoDB models
    │   ├── User.js
    │   ├── Group.js
    │   └── Expense.js
    └── routes/             # API routes
        ├── auth.js
        ├── groups.js
        └── expenses.js
```
