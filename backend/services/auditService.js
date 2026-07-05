import { AuditLog } from '../models/AuditLog.js';
import { logger } from '../utils/logger.js';

/**
 * Fire-and-forget audit logging. Never throws — audit failures
 * must not break the main request flow.
 */
export function recordAudit({ organization, user, action, entityType = '', entityId = '', metadata = {}, req }) {
  const doc = {
    organization: organization || null,
    user: user || null,
    action,
    entityType,
    entityId: entityId ? String(entityId) : '',
    metadata,
    ip: req?.ip || '',
    userAgent: req?.headers?.['user-agent'] || '',
  };

  AuditLog.create(doc).catch((err) => {
    logger.warn(`Audit log failed for action "${action}": ${err.message}`);
  });
}
