import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/authService.js';
import { Organization } from '../models/Organization.js';
import { env } from '../config/env.js';

const REFRESH_COOKIE = 'maintainos_refresh';

function setRefreshCookie(res, token, rememberMe = false) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/api/v1/auth',
    maxAge: rememberMe ? 30 * 86400000 : 7 * 86400000,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
}

export const register = asyncHandler(async (req, res) => {
  const { user, organization, accessToken, refreshToken } = await authService.registerOrganization(
    req.body,
    req
  );

  setRefreshCookie(res, refreshToken);

  res.status(201).json({
    success: true,
    data: {
      user: user.toSafeJSON(),
      organization: {
        id: organization._id.toString(),
        name: organization.name,
        slug: organization.slug,
        status: organization.status,
        timezone: organization.timezone,
        currency: organization.currency,
      },
      accessToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;
  const { user, accessToken, refreshToken } = await authService.login(
    { email, password, rememberMe: Boolean(rememberMe) },
    req
  );

  setRefreshCookie(res, refreshToken, Boolean(rememberMe));

  const organization = user.organization
    ? await Organization.findById(user.organization).select('name slug status timezone currency logoUrl')
    : null;

  res.json({
    success: true,
    data: {
      user: user.toSafeJSON(),
      organization: organization
        ? {
            id: organization._id.toString(),
            name: organization.name,
            slug: organization.slug,
            status: organization.status,
            timezone: organization.timezone,
            currency: organization.currency,
            logoUrl: organization.logoUrl,
          }
        : null,
      accessToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshValue = req.cookies?.[REFRESH_COOKIE];
  const { user, accessToken, refreshToken } = await authService.rotateRefreshToken(refreshValue, req);

  setRefreshCookie(res, refreshToken);

  res.json({
    success: true,
    data: { user: user.toSafeJSON(), accessToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshValue = req.cookies?.[REFRESH_COOKIE];
  await authService.logout(refreshValue, req.user, req);
  clearRefreshCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  const organization = req.user.organization
    ? await Organization.findById(req.user.organization).select('name slug status timezone currency logoUrl')
    : null;

  res.json({
    success: true,
    data: {
      user: req.user.toSafeJSON(),
      organization: organization
        ? {
            id: organization._id.toString(),
            name: organization.name,
            slug: organization.slug,
            status: organization.status,
            timezone: organization.timezone,
            currency: organization.currency,
            logoUrl: organization.logoUrl,
          }
        : null,
    },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { resetToken } = await authService.requestPasswordReset(req.body.email);

  // In dev, log the reset token for testing. Never expose it in the API response.
  if (!env.isProduction && resetToken) {
    console.log(`[DEV] Password reset token for ${req.body.email}: ${resetToken}`);
  }

  res.json({
    success: true,
    message: 'If an account exists with this email, a reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body, req);
  res.json({ success: true, message: 'Password has been reset. Please sign in.' });
});
