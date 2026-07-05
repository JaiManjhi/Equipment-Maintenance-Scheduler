import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { ApiError } from '../utils/apiError.js';
import {
  signAccessToken,
  generateRefreshTokenValue,
  hashToken,
  generateRandomToken,
  refreshTokenExpiry,
} from '../utils/tokens.js';
import { ROLES, ORG_STATUS, USER_STATUS } from '../constants/index.js';
import { recordAudit } from './auditService.js';

async function issueTokenPair(user, { rememberMe = false, req } = {}) {
  const accessToken = signAccessToken(user);
  const refreshValue = generateRefreshTokenValue();

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshValue),
    expiresAt: refreshTokenExpiry(rememberMe),
    rememberMe,
    userAgent: req?.headers?.['user-agent'] || '',
    ip: req?.ip || '',
  });

  return { accessToken, refreshToken: refreshValue };
}

/**
 * Registers a new organization together with its primary admin.
 * Uses a transaction when available; falls back to sequential creation
 * with cleanup for standalone MongoDB instances.
 */
export async function registerOrganization(payload, req) {
  const {
    companyName, businessType, industry, employeeRange, timezone, currency,
    firstName, lastName, email, password,
  } = payload;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const slug = await Organization.generateSlug(companyName);

  let organization;
  let user;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      [organization] = await Organization.create(
        [{
          name: companyName,
          slug,
          businessType,
          industry,
          employeeRange,
          timezone,
          currency,
          status: ORG_STATUS.TRIAL,
        }],
        { session }
      );

      [user] = await User.create(
        [{
          firstName,
          lastName,
          email,
          password,
          role: ROLES.ORG_ADMIN,
          organization: organization._id,
          status: USER_STATUS.ACTIVE,
          emailVerificationToken: hashToken(generateRandomToken()),
          emailVerificationExpires: new Date(Date.now() + 24 * 3600000),
        }],
        { session }
      );

      organization.createdBy = user._id;
      await organization.save({ session });
    });
  } catch (err) {
    // Transactions require replica sets; fall back for standalone Mongo
    if (err.message?.includes('Transaction') || err.codeName === 'IllegalOperation') {
      organization = await Organization.create({
        name: companyName, slug, businessType, industry, employeeRange, timezone, currency,
        status: ORG_STATUS.TRIAL,
      });
      try {
        user = await User.create({
          firstName, lastName, email, password,
          role: ROLES.ORG_ADMIN,
          organization: organization._id,
          status: USER_STATUS.ACTIVE,
        });
        organization.createdBy = user._id;
        await organization.save();
      } catch (userErr) {
        await Organization.deleteOne({ _id: organization._id });
        throw userErr;
      }
    } else {
      throw err;
    }
  } finally {
    await session.endSession();
  }

  recordAudit({
    organization: organization._id,
    user: user._id,
    action: 'org.registered',
    entityType: 'Organization',
    entityId: organization._id,
    metadata: { companyName },
    req,
  });

  const tokens = await issueTokenPair(user, { rememberMe: false, req });
  return { user, organization, ...tokens };
}

export async function login({ email, password, rememberMe = false }, req) {
  // Multiple users can share the same email across orgs (compound unique index).
  // We must try password against every match, not just the first findOne result.
  const candidates = await User.find({ email: email.toLowerCase() }).select('+password').limit(10);

  let matched = null;
  for (const candidate of candidates) {
    if (await candidate.comparePassword(password)) {
      matched = candidate;
      break;
    }
  }

  if (!matched) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (matched.status === USER_STATUS.SUSPENDED) {
    throw ApiError.forbidden('Your account has been suspended');
  }

  if (matched.organization) {
    const org = await Organization.findById(matched.organization);
    if (!org || org.status === ORG_STATUS.SUSPENDED) {
      throw ApiError.forbidden('Your organization is suspended. Contact support.');
    }
  }

  matched.lastLoginAt = new Date();
  await matched.save();

  recordAudit({
    organization: matched.organization,
    user: matched._id,
    action: 'auth.login',
    entityType: 'User',
    entityId: matched._id,
    req,
  });

  const tokens = await issueTokenPair(matched, { rememberMe, req });
  return { user: matched, ...tokens };
}

export async function rotateRefreshToken(refreshValue, req) {
  if (!refreshValue) {
    throw ApiError.unauthorized('Refresh token missing');
  }

  const tokenDoc = await RefreshToken.findOne({ tokenHash: hashToken(refreshValue) });
  if (!tokenDoc || !tokenDoc.isActive()) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(tokenDoc.user);
  if (!user || user.status === USER_STATUS.SUSPENDED) {
    throw ApiError.unauthorized('Account unavailable');
  }

  // Rotate: revoke old, issue new
  const newValue = generateRefreshTokenValue();
  tokenDoc.revokedAt = new Date();
  tokenDoc.replacedByHash = hashToken(newValue);
  await tokenDoc.save();

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(newValue),
    expiresAt: refreshTokenExpiry(tokenDoc.rememberMe),
    rememberMe: tokenDoc.rememberMe,
    userAgent: req?.headers?.['user-agent'] || '',
    ip: req?.ip || '',
  });

  return { user, accessToken: signAccessToken(user), refreshToken: newValue };
}

export async function logout(refreshValue, user, req) {
  if (refreshValue) {
    await RefreshToken.updateOne(
      { tokenHash: hashToken(refreshValue), revokedAt: null },
      { revokedAt: new Date() }
    );
  }
  if (user) {
    recordAudit({
      organization: user.organization,
      user: user._id,
      action: 'auth.logout',
      entityType: 'User',
      entityId: user._id,
      req,
    });
  }
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  // Always behave the same to avoid email enumeration
  if (!user) return { resetToken: null };

  const resetToken = generateRandomToken();
  user.passwordResetToken = hashToken(resetToken);
  user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
  await user.save();

  // NOTE: In production this token is emailed. Email delivery is wired in
  // the automation phase; the API contract is final.
  return { resetToken };
}

export async function resetPassword({ token, password }, req) {
  const user = await User.findOne({
    passwordResetToken: hashToken(token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    throw ApiError.badRequest('Reset link is invalid or has expired');
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Revoke all sessions after password change
  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });

  recordAudit({
    organization: user.organization,
    user: user._id,
    action: 'auth.password_reset',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return user;
}
