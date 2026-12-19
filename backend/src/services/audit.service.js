/**
 * Structured In-Memory Audit Logger
 */
class AuditService {
  constructor() {
    this.logs = [];
  }

  record({ actor = 'system', role = 'system', action, resourceType, resourceId = null, details = {} }) {
    const entry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      actor,
      role,
      action,
      resourceType,
      resourceId,
      details,
    };
    this.logs.unshift(entry);
    if (this.logs.length > 500) this.logs.length = 500;
    return entry;
  }

  list({ limit = 100, resourceId = null } = {}) {
    let items = this.logs;
    if (resourceId) {
      items = items.filter((l) => l.resourceId === resourceId);
    }
    return items.slice(0, limit);
  }
}

module.exports = new AuditService();
