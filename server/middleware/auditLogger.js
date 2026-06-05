/**
 * Audit logging middleware for security-critical operations
 * Logs all equipment status changes, deletions, and configuration modifications
 */
export function auditLog(operation, details) {
  const timestamp = new Date().toISOString();
  const auditEntry = {
    timestamp,
    operation,
    userId: details.userId,
    ipAddress: details.ipAddress,
    resourceType: details.resourceType,
    resourceId: details.resourceId,
    action: details.action,
    changes: details.changes,
    status: details.status,
  };
  
  // Log to audit database
  console.log('[AUDIT]', JSON.stringify(auditEntry));
  // In production: store in Audit collection with TTL
}

export function auditMiddleware(req, res, next) {
  req.auditLog = (operation, details) => {
    auditLog(operation, { ...details, userId: req.user?.id, ipAddress: req.ip });
  };
  next();
}
