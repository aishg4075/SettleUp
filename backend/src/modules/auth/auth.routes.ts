import { Router } from 'express';
import passport from 'passport';
import { requireAuth } from '../../middleware/auth';
import * as authController from './auth.controller';

const router = Router();

// Google OAuth
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false }),
);

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  authController.googleCallback,
);

// Dev login (non-production only)
router.post('/dev-login', authController.devLogin);

// Get current user
router.get('/me', requireAuth, authController.getMe);

// Logout
router.post('/logout', authController.logout);

export default router;
