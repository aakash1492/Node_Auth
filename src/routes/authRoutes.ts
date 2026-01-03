import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  logout,
  getDashboard,
} from '../controllers/authController';
import { isAuthenticated, redirectIfAuthenticated } from '../middleware/auth';

const router = Router();

// Validation rules
const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Name must be at least 2 characters'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];

const loginValidation = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Routes
// GET /register - Check if already authenticated (returns JSON)
router.get('/register', redirectIfAuthenticated, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Registration endpoint available'
  });
});

router.post('/register', redirectIfAuthenticated, registerValidation, register);

// GET /login - Check if already authenticated (returns JSON)
router.get('/login', redirectIfAuthenticated, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Login endpoint available'
  });
});

router.post('/login', redirectIfAuthenticated, loginValidation, login);

router.get('/logout', logout);

router.get('/dashboard', isAuthenticated, getDashboard);

export default router;

