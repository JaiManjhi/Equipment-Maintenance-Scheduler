import { verifyAccessToken } from '../utils/tokens.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';
import { USER_STATUS, ROLES } from '../constants/index.js';

/**
 * Authenticates the request via Bearer token.
 * Attaches req.user (mongoose doc) and req.organizationId (string|null).
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    throw ApiError.unauthorized('Authentication token missing');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Token expired');
    }
    throw ApiError.unauthorized('Invalid token');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('User no longer exists');
  }
  if (user.status === USER_STATUS.SUSPENDED) {
    throw ApiError.forbidden('Your account has been suspended');
  }
  if (user.status === USER_STATUS.INVITED) {
    throw ApiError.forbidden('Your account is pending activation');
  }

  req.user = user;
  req.organizationId = user.organization ? user.organization.toString() : null;
  next();
});

/**
 * Role-based access control. Usage: authorize(ROLES.ORG_ADMIN, ROLES.MAINTENANCE_MANAGER)
 * Super admin always passes.
 */
export const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized());
  }
  if (req.user.role === ROLES.SUPER_ADMIN) {
    return next();
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(ApiError.forbidden());
  }
  next();
};

/**
 * Tenant isolation guard: ensures non-super-admin users belong to an organization.
 * All org-scoped queries MUST filter by req.organizationId.
 */
export const requireOrganization = (req, _res, next) => {
  if (req.user?.role === ROLES.SUPER_ADMIN) {
    return next();
  }
  if (!req.organizationId) {
    return next(ApiError.forbidden('No organization associated with this account'));
  }
  next();
};
