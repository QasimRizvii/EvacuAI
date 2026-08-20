/**
 * Hazard Model
 */
const HAZARD_TYPES = ['fire', 'smoke', 'blocked_path', 'structural_damage', 'other'];
const SEVERITY_LEVELS = ['low', 'medium', 'high', 'critical'];

class Hazard {
  constructor({ id, buildingId, floorId, nodeId, edgeId, type = 'fire', severity = 'high', active = true }) {
    this.id = id;
    this.buildingId = buildingId || null;
    this.floorId = floorId || null;
    this.nodeId = nodeId || null;
    this.edgeId = edgeId || null;
    this.type = HAZARD_TYPES.includes(type) ? type : 'other';
    this.severity = SEVERITY_LEVELS.includes(severity) ? severity : 'high';
    this.active = active !== false;
  }

  toJSON() {
    return {
      id: this.id,
      buildingId: this.buildingId,
      floorId: this.floorId,
      nodeId: this.nodeId,
      edgeId: this.edgeId,
      type: this.type,
      severity: this.severity,
      active: this.active
    };
  }
}

Hazard.TYPES = HAZARD_TYPES;
Hazard.SEVERITIES = SEVERITY_LEVELS;

module.exports = Hazard;
