/**
 * Route Risk Assessor
 * Evaluates the overall safety level of a calculated evacuation route.
 */

/**
 * Calculates risk level for a route
 * @param {Array<string>} nodeIds - Ordered array of node IDs in route
 * @param {Array<object>} activeHazards - List of active hazards
 * @returns {string} Risk category ('low' | 'medium' | 'high' | 'critical')
 */
function evaluateRouteRisk(nodeIds = [], activeHazards = []) {
  if (!nodeIds || nodeIds.length === 0) return 'critical';
  if (!activeHazards || activeHazards.length === 0) return 'low';

  const routeNodeSet = new Set(nodeIds);
  let highestSeverityWeight = 0;

  for (const hazard of activeHazards) {
    if (!hazard.active) continue;

    // Check direct hit on route node
    if (hazard.nodeId && routeNodeSet.has(hazard.nodeId)) {
      switch (hazard.severity) {
        case 'critical':
          highestSeverityWeight = Math.max(highestSeverityWeight, 100);
          break;
        case 'high':
          highestSeverityWeight = Math.max(highestSeverityWeight, 75);
          break;
        case 'medium':
          highestSeverityWeight = Math.max(highestSeverityWeight, 45);
          break;
        case 'low':
          highestSeverityWeight = Math.max(highestSeverityWeight, 20);
          break;
        default:
          highestSeverityWeight = Math.max(highestSeverityWeight, 30);
      }
    }
  }

  if (highestSeverityWeight >= 90) return 'critical';
  if (highestSeverityWeight >= 60) return 'high';
  if (highestSeverityWeight >= 30) return 'medium';
  return 'low';
}

module.exports = {
  evaluateRouteRisk
};
