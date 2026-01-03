import { Request, Response, NextFunction } from 'express';
import { verifyToken, verifyRefreshToken, generateToken } from '../utils/jwt';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

// Middleware to check if user is authenticated
export const isAuthenticated = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies.token;
    const refreshToken = req.cookies.refreshToken;

    if (!token && !refreshToken) {
      // Return JSON instead of redirect
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        redirectTo: '/auth/login'
      });
      return;
    }

    let decoded;

    // Try to verify the access token first
    if (token) {
      try {
        decoded = verifyToken(token);
      } catch (error) {
        // Access token expired, try refresh token
        if (refreshToken) {
          try {
            decoded = verifyRefreshToken(refreshToken);
            
            // Generate new access token
            const newToken = generateToken({
              userId: decoded.userId,
              email: decoded.email,
              role: decoded.role,
            });

            // Set new token in cookie
            res.cookie('token', newToken, {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'strict',
              maxAge: 15 * 60 * 1000, // 15 minutes
            });
          } catch (refreshError) {
            // Both tokens invalid, clear cookies and return error
            res.clearCookie('token');
            res.clearCookie('refreshToken');
            res.status(401).json({
              success: false,
              message: 'Session expired. Please login again.',
              redirectTo: '/auth/login'
            });
            return;
          }
        } else {
          // No refresh token, clear and return error
          res.clearCookie('token');
          res.status(401).json({
            success: false,
            message: 'Authentication required',
            redirectTo: '/auth/login'
          });
          return;
        }
      }
    } else if (refreshToken) {
      // Only refresh token available
      try {
        decoded = verifyRefreshToken(refreshToken);
        
        // Generate new access token
        const newToken = generateToken({
          userId: decoded.userId,
          email: decoded.email,
          role: decoded.role,
        });

        // Set new token in cookie
        res.cookie('token', newToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 15 * 60 * 1000, // 15 minutes
        });
      } catch (error) {
        res.clearCookie('refreshToken');
        res.status(401).json({
          success: false,
          message: 'Session expired. Please login again.',
          redirectTo: '/auth/login'
        });
        return;
      }
    } else {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        redirectTo: '/auth/login'
      });
      return;
    }

    // Attach user info to request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    res.clearCookie('token');
    res.clearCookie('refreshToken');
    res.status(401).json({
      success: false,
      message: 'Authentication failed',
      redirectTo: '/auth/login'
    });
  }
};

// Middleware to check if user is admin
export const isAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  // Return JSON instead of plain text
  res.status(403).json({
    success: false,
    message: 'Access denied. Admin only.'
  });
};

// Middleware to redirect if already authenticated
// For API, returns info if already authenticated
export const redirectIfAuthenticated = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies.token;
    const refreshToken = req.cookies.refreshToken;

    if (token || refreshToken) {
      // Check if token is valid
      if (token) {
        try {
          verifyToken(token);
          // User already authenticated - return info instead of redirect
          res.status(200).json({
            success: true,
            message: 'Already authenticated',
            redirectTo: '/auth/dashboard'
          });
          return;
        } catch (error) {
          // Token expired, check refresh token
          if (refreshToken) {
            try {
              verifyRefreshToken(refreshToken);
              res.status(200).json({
                success: true,
                message: 'Already authenticated',
                redirectTo: '/auth/dashboard'
              });
              return;
            } catch (error) {
              // Both invalid, continue to login/register
            }
          }
        }
      } else if (refreshToken) {
        try {
          verifyRefreshToken(refreshToken);
          res.status(200).json({
            success: true,
            message: 'Already authenticated',
            redirectTo: '/auth/dashboard'
          });
          return;
        } catch (error) {
          // Refresh token invalid, continue
        }
      }
    }
    next();
  } catch (error) {
    next();
  }
};

