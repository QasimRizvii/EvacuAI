/**
 * Floor Model
 */
class Floor {
  constructor({ id, buildingId, name, level = 0, nodes = [], edges = [] }) {
    this.id = id;
    this.buildingId = buildingId;
    this.name = name || 'Unnamed Floor';
    this.level = level;
    this.nodes = Array.isArray(nodes) ? nodes : [];
    this.edges = Array.isArray(edges) ? edges : [];
  }

  toJSON() {
    return {
      id: this.id,
      buildingId: this.buildingId,
      name: this.name,
      level: this.level,
      nodes: this.nodes,
      edges: this.edges
    };
  }
}

module.exports = Floor;
