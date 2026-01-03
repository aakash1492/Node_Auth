# Authentication & Authorization Documentation

This document provides a comprehensive overview of the authentication and authorization mechanisms used in this project.

## Table of Contents

1. [Overview](#overview)
2. [Technologies Used](#technologies-used)
3. [Password Hashing with bcrypt](#password-hashing-with-bcrypt)
4. [JWT (JSON Web Tokens)](#jwt-json-web-tokens)
5. [Authentication Flow](#authentication-flow)
6. [Authorization](#authorization)
7. [Security Features](#security-features)
8. [API Endpoints](#api-endpoints)
9. [Error Handling](#error-handling)

---

## Overview

This authentication system implements a secure, stateless authentication mechanism using:
- **bcrypt** for password hashing
- **JWT (JSON Web Tokens)** for session management
- **HTTP-only cookies** for token storage
- **Refresh tokens** for extended sessions

The system follows industry best practices for security and provides both authentication (who you are) and authorization (what you can do).

---

## Technologies Used

### 1. bcrypt (bcryptjs)

**Package**: `bcryptjs`  
**Purpose**: Password hashing and verification

**Why bcrypt?**
- Designed specifically for password hashing
- Includes automatic salting (prevents rainbow table attacks)
- Computationally expensive (slows down brute-force attacks)
- Industry standard for password security

**Implementation Location**: `src/models/User.ts`

### 2. JWT (jsonwebtoken)

**Package**: `jsonwebtoken`  
**Purpose**: Creating and verifying JSON Web Tokens for authentication

**Why JWT?**
- Stateless authentication (no server-side session storage)
- Compact and URL-safe
- Can include user claims (id, email, role)
- Self-contained (includes expiration)

**Implementation Location**: `src/utils/jwt.ts`

### 3. Cookie Parser

**Package**: `cookie-parser`  
**Purpose**: Parsing HTTP cookies from requests

**Why Cookies?**
- HTTP-only cookies prevent XSS attacks
- Secure flag ensures HTTPS-only transmission
- SameSite prevents CSRF attacks
- Automatic inclusion in requests

---

## Password Hashing with bcrypt

### How It Works

1. **Registration**: When a user registers, their password is hashed before storage
2. **Login**: When a user logs in, their provided password is compared against the stored hash
3. **Security**: The original password is never stored in the database

### Implementation Details

```typescript
// Password hashing happens automatically before saving (pre-save hook)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  const salt = await bcrypt.genSalt(10);  // Generate salt with 10 rounds
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Password comparison method
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return await bcrypt.compare(candidatePassword, this.password);
};
```

### Key Features

- **Automatic Hashing**: Passwords are hashed automatically when creating/updating users
- **Salt Rounds**: Uses 10 salt rounds (balance between security and performance)
- **Secure Comparison**: Uses bcrypt's built-in comparison (timing-safe)
- **No Plain Text Storage**: Original passwords are never stored

### Security Benefits

1. **Rainbow Table Protection**: Each password gets a unique salt
2. **Brute Force Resistance**: Hashing is computationally expensive
3. **Timing Attack Protection**: Comparison is constant-time

---

## JWT (JSON Web Tokens)

### Token Structure

A JWT consists of three parts separated by dots (`.`):
1. **Header**: Algorithm and token type
2. **Payload**: User data (userId, email, role)
3. **Signature**: Ensures token integrity

### Token Types

#### 1. Access Token
- **Purpose**: Short-lived token for API authentication
- **Expiration**: 15 minutes (default)
- **Storage**: HTTP-only cookie
- **Usage**: Sent with every authenticated request

#### 2. Refresh Token
- **Purpose**: Long-lived token for obtaining new access tokens
- **Expiration**: 7 days (default)
- **Storage**: HTTP-only cookie
- **Usage**: Used to refresh expired access tokens

### Implementation

```typescript
// Generate Access Token
export const generateToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '15m'  // 15 minutes
  });
};

// Generate Refresh Token
export const generateRefreshToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d'  // 7 days
  });
};

// Verify Token
export const verifyToken = (token: string): JWTPayload => {
  return jwt.verify(token, process.env.JWT_SECRET) as JWTPayload;
};
```

### Token Payload Structure

```typescript
interface JWTPayload {
  userId: string;    // User's MongoDB ID
  email: string;     // User's email
  role: string;      // User's role ('user' or 'admin')
}
```

### Token Refresh Flow

1. User makes request with expired access token
2. Middleware detects expired token
3. System checks for valid refresh token
4. If refresh token is valid:
   - New access token is generated
   - New token is set in cookie
   - Request proceeds
5. If refresh token is invalid:
   - User must login again
   - Cookies are cleared

---

## Authentication Flow

### Registration Flow

```
1. User submits registration form
   ↓
2. Validation checks (name, email, password)
   ↓
3. Check if user already exists
   ↓
4. Hash password (automatic via pre-save hook)
   ↓
5. Create user in database
   ↓
6. Generate JWT tokens (access + refresh)
   ↓
7. Set tokens in HTTP-only cookies
   ↓
8. Return success response with user data
```

### Login Flow

```
1. User submits login credentials
   ↓
2. Validation checks (email, password)
   ↓
3. Find user by email (include password field)
   ↓
4. Compare provided password with stored hash
   ↓
5. If match:
   - Generate JWT tokens (access + refresh)
   - Set tokens in HTTP-only cookies
   - Return success response with user data
   ↓
6. If no match:
   - Return 401 error
```

### Authentication Middleware Flow

```
1. Request arrives at protected route
   ↓
2. Middleware checks for access token in cookies
   ↓
3. If token exists:
   - Verify token
   - If valid: Attach user to request, proceed
   - If expired: Check refresh token
     ↓
     If refresh token valid:
     - Generate new access token
     - Set new token in cookie
     - Attach user to request, proceed
     ↓
     If refresh token invalid:
     - Clear cookies
     - Return 401 error
   ↓
4. If no token:
   - Return 401 error
```

---

## Authorization

### Role-Based Access Control (RBAC)

The system implements role-based authorization with two roles:

1. **user**: Default role for regular users
2. **admin**: Elevated role for administrative access

### Authorization Middleware

#### `isAuthenticated`
- **Purpose**: Verify user is logged in
- **Usage**: Protect routes that require authentication
- **Response**: Returns 401 if not authenticated

```typescript
router.get('/dashboard', isAuthenticated, getDashboard);
```

#### `isAdmin`
- **Purpose**: Verify user has admin role
- **Usage**: Protect admin-only routes
- **Response**: Returns 403 if not admin
- **Requires**: Must be used after `isAuthenticated`

```typescript
router.delete('/users/:id', isAuthenticated, isAdmin, deleteUser);
```

### Implementation

```typescript
// Check if user is admin
export const isAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403).json({
    success: false,
    message: 'Access denied. Admin only.'
  });
};
```

---

## Security Features

### 1. HTTP-Only Cookies

**Protection**: Prevents JavaScript access to tokens (XSS protection)

```typescript
res.cookie('token', token, {
  httpOnly: true,  // Cannot be accessed via JavaScript
  secure: process.env.NODE_ENV === 'production',  // HTTPS only in production
  sameSite: 'strict',  // CSRF protection
  maxAge: 15 * 60 * 1000
});
```

### 2. Secure Flag

**Protection**: Ensures cookies are only sent over HTTPS in production

### 3. SameSite Attribute

**Protection**: Prevents CSRF (Cross-Site Request Forgery) attacks

### 4. Password Hashing

**Protection**: Even if database is compromised, passwords cannot be recovered

### 5. Token Expiration

**Protection**: Limits damage if token is stolen
- Access tokens: 15 minutes
- Refresh tokens: 7 days

### 6. Refresh Token Rotation

**Protection**: Refresh tokens can be rotated to invalidate old sessions

### 7. Environment Variables

**Protection**: Sensitive keys stored in environment variables, not in code

**Required Variables**:
```env
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-key-here (optional)
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

---

## API Endpoints

### Authentication Endpoints

#### POST `/auth/register`
Register a new user

**Request Body**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "user"  // optional, defaults to "user"
}
```

**Success Response** (201):
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": "user_id",
    "email": "john@example.com",
    "name": "John Doe",
    "role": "user"
  }
}
```

**Error Response** (400):
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [...],
  "data": {...}
}
```

#### POST `/auth/login`
Login with email and password

**Request Body**:
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Success Response** (200):
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "user_id",
    "email": "john@example.com",
    "name": "John Doe",
    "role": "user"
  }
}
```

**Error Response** (401):
```json
{
  "success": false,
  "message": "Invalid email or password",
  "errors": [...]
}
```

#### GET `/auth/logout`
Logout current user

**Success Response** (200):
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

#### GET `/auth/dashboard`
Get user dashboard (requires authentication)

**Headers**: Cookies with `token` or `refreshToken`

**Success Response** (200):
```json
{
  "success": true,
  "user": {
    "id": "user_id",
    "email": "john@example.com",
    "role": "user"
  }
}
```

**Error Response** (401):
```json
{
  "success": false,
  "message": "Authentication required",
  "redirectTo": "/auth/login"
}
```

---

## Error Handling

### Standard Error Response Format

All errors follow a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [  // Optional: validation errors
    {
      "msg": "Error message",
      "param": "field_name",
      "location": "body"
    }
  ]
}
```

### HTTP Status Codes

- **200**: Success
- **201**: Created (registration)
- **400**: Bad Request (validation errors)
- **401**: Unauthorized (authentication required)
- **403**: Forbidden (insufficient permissions)
- **404**: Not Found
- **500**: Internal Server Error

### Common Error Scenarios

1. **Invalid Credentials** (401)
   - Wrong email or password
   - User doesn't exist

2. **Validation Errors** (400)
   - Missing required fields
   - Invalid email format
   - Password too short

3. **Authentication Required** (401)
   - No token provided
   - Token expired and refresh token invalid

4. **Authorization Failed** (403)
   - User doesn't have required role (e.g., admin)

5. **Server Errors** (500)
   - Database connection issues
   - Unexpected errors

---

## Best Practices

### For Developers

1. **Always validate input** before processing
2. **Never log passwords** or sensitive data
3. **Use environment variables** for secrets
4. **Implement rate limiting** for login endpoints
5. **Monitor failed login attempts** for security
6. **Use HTTPS in production**
7. **Regularly rotate JWT secrets**
8. **Implement token blacklisting** for logout (optional)

### For Frontend Integration

1. **Include credentials** in fetch requests:
   ```javascript
   fetch('/auth/login', {
     method: 'POST',
     credentials: 'include',  // Important for cookies
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ email, password })
   });
   ```

2. **Handle 401 responses** by redirecting to login
3. **Store user data** in frontend state after successful login
4. **Clear user data** on logout
5. **Implement token refresh** logic if needed

---

## Environment Variables

Create a `.env` file in the project root:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/auth-db

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-optional
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Frontend (for CORS)
FRONTEND_URL=http://localhost:3000,http://localhost:5173
```

**Security Note**: Never commit `.env` files to version control. Use strong, random secrets in production.

---

## Troubleshooting

### Common Issues

1. **"JWT_SECRET is not defined"**
   - Solution: Add `JWT_SECRET` to your `.env` file

2. **Cookies not being sent**
   - Solution: Ensure `credentials: 'include'` in fetch requests
   - Check CORS configuration

3. **Token expired immediately**
   - Solution: Check `JWT_EXPIRES_IN` environment variable
   - Verify server time is correct

4. **Password comparison fails**
   - Solution: Ensure password is hashed before saving
   - Check that `select('+password')` is used when finding user

---

## Additional Resources

- [bcrypt Documentation](https://www.npmjs.com/package/bcryptjs)
- [JWT.io](https://jwt.io/) - JWT Debugger and Documentation
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)

---

## Summary

This authentication system provides:

✅ Secure password storage with bcrypt  
✅ Stateless authentication with JWT  
✅ Token refresh mechanism  
✅ Role-based authorization  
✅ HTTP-only cookie security  
✅ CSRF and XSS protection  
✅ Comprehensive error handling  

The system is production-ready and follows industry best practices for security and authentication.

