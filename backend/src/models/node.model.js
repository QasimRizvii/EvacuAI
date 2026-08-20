/**
 * Node Model
 */
const VALID_NODE_TYPES = ['room', 'corridor', 'junction', 'staircase', 'elevator', 'exit'];

class Node {
  constructor({ id, floorId, type = 'room', name, x = 0, y = 0, z = 0 }) {
    this.id = id;
    this.floorId = floorId;
    this.type = VALID_NODE_TYPES.includes(type) ? type : 'room';
    this.name = name || id;
    this.x = Number(x) || 0;
    this.y = Number(y) || 0;
    this.z = Number(z) || 0;
  }

  toJSON() {
    return {
      id: this.id,
      floorId: this.floorId,
      type: this.type,
      name: this.name,
      x: this.x,
      y: this.y,
      z: this.z
    };
  }
}

Node.VALID_TYPES = VALID_NODE_TYPES;

module.exports = Node;
