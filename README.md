# Node.js Authentication & Authorization

A complete authentication and authorization system built with Node.js, TypeScript, MongoDB (Mongoose), and EJS.

## Features

- ✅ User registration and login
- ✅ Password hashing with bcrypt
- ✅ JWT-based authentication with HTTP-only cookies
- ✅ Refresh token support for secure token rotation
- ✅ Role-based authorization (user/admin)
- ✅ MongoDB integration with Mongoose
- ✅ EJS templates for login/registration pages
- ✅ Input validation
- ✅ TypeScript for type safety

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

## Installation

1. Clone the repository or navigate to the project directory

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```bash
cp .env.example .env
```

4. Update the `.env` file with your MongoDB connection string and JWT secrets:
```
MONGODB_URI=mongodb://localhost:27017/auth-db
JWT_SECRET=your-jwt-secret-key-here-change-this
JWT_REFRESH_SECRET=your-refresh-token-secret-here-optional
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
PORT=3000
NODE_ENV=development
```

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

## Project Structure

```
├── src/
│   ├── config/
│   │   └── database.ts          # MongoDB connection
│   ├── controllers/
│   │   └── authController.ts    # Authentication logic
│   ├── middleware/
│   │   └── auth.ts              # Auth middleware
│   ├── models/
│   │   └── User.ts              # User schema
│   ├── routes/
│   │   └── authRoutes.ts        # Authentication routes
│   ├── utils/
│   │   └── jwt.ts               # JWT token utilities
│   └── server.ts                # Express server setup
├── views/
│   ├── partials/
│   │   ├── header.ejs
│   │   └── footer.ejs
│   ├── dashboard.ejs
│   ├── login.ejs
│   ├── register.ejs
│   ├── 404.ejs
│   └── error.ejs
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

## Routes

- `GET /` - Redirects to login or dashboard
- `GET /auth/login` - Login page
- `POST /auth/login` - Login handler
- `GET /auth/register` - Registration page
- `POST /auth/register` - Registration handler
- `GET /auth/logout` - Logout handler
- `GET /auth/dashboard` - Protected dashboard page

## User Model

The User schema includes:
- `name` - User's full name
- `email` - Unique email address
- `password` - Hashed password
- `role` - User role (user/admin)
- `createdAt` - Timestamp
- `updatedAt` - Timestamp

## Middleware

- `isAuthenticated` - Checks if user is logged in
- `isAdmin` - Checks if user has admin role
- `redirectIfAuthenticated` - Redirects authenticated users away from login/register pages

## Security Features

- Password hashing with bcrypt
- JWT-based authentication with HTTP-only cookies
- Refresh token support for automatic token renewal
- XSS protection (HTTP-only cookies)
- CSRF protection (SameSite cookie attribute)
- Input validation with express-validator
- Short-lived access tokens (15 minutes default)
- Long-lived refresh tokens (7 days default)

## License

ISC

