# Working Without EJS: JSON API Approach

## Overview

When not using EJS (or any server-side templating), you typically build a **REST API** that returns JSON responses. The frontend (React, Vue, Angular, or vanilla JavaScript) handles rendering.

## Key Differences

### 1. **Response Format**

**With EJS (Server-Side Rendering):**
```typescript
res.render('login', { errors: errors.array() });
res.redirect('/auth/dashboard');
```

**Without EJS (JSON API):**
```typescript
res.status(400).json({
  success: false,
  errors: errors.array()
});

res.status(200).json({
  success: true,
  message: 'Login successful',
  user: { id, email, role }
});
```

### 2. **Authentication Flow**

**With EJS:**
- Uses `res.redirect()` to navigate between pages
- Server handles all routing

**Without EJS:**
- Returns JSON with status codes
- Frontend handles navigation based on response
- Can still use cookies for tokens (works with JSON API)

### 3. **Error Handling**

**With EJS:**
```typescript
res.status(400).render('register', { errors: [...] });
```

**Without EJS:**
```typescript
res.status(400).json({
  success: false,
  message: 'Validation failed',
  errors: [...]
});
```

## Common Response Patterns

### Success Response
```typescript
res.status(200).json({
  success: true,
  message: 'Operation successful',
  data: { /* your data */ }
});
```

### Error Response
```typescript
res.status(400).json({
  success: false,
  message: 'Error description',
  errors: [ /* validation errors */ ]
});
```

### Authentication Required
```typescript
res.status(401).json({
  success: false,
  message: 'Authentication required',
  redirectTo: '/auth/login' // Frontend uses this
});
```

## Frontend Integration

Your frontend would make requests like:

```javascript
// Login example
const response = await fetch('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include', // Important for cookies
  body: JSON.stringify({ email, password })
});

const data = await response.json();

if (data.success) {
  // Redirect to dashboard (frontend handles this)
  window.location.href = '/dashboard';
} else {
  // Show errors (frontend handles this)
  displayErrors(data.errors);
}
```

## Benefits of JSON API Approach

1. **Separation of Concerns**: Backend handles logic, frontend handles UI
2. **Flexibility**: Same API can serve web, mobile, desktop apps
3. **Modern**: Aligns with modern frontend frameworks (React, Vue, etc.)
4. **Scalability**: Easier to scale frontend and backend independently

## Alternative: Using Authorization Headers

Instead of cookies, you can use Authorization headers:

```typescript
// In middleware
const token = req.headers.authorization?.split(' ')[1]; // "Bearer <token>"

// In response
res.status(200).json({
  success: true,
  token: newToken, // Client stores this
  user: { ... }
});
```

## Files to Modify

1. **Controllers**: Replace `res.render()` with `res.json()`
2. **Middleware**: Replace `res.redirect()` with `res.status().json()`
3. **Server**: Remove view engine setup, add CORS if needed
4. **Error Handlers**: Return JSON instead of rendering error pages

See the example files in this directory for complete implementations.

