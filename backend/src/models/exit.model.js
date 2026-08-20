/**
 * Exit Model
 */
class Exit {
  constructor({ id, nodeId, type = 'emergency_exit', floorId }) {
    this.id = id;
    this.nodeId = nodeId;
    this.type = type || 'emergency_exit';
    this.floorId = floorId;
  }

  toJSON() {
    return {
      id: this.id,
      nodeId: this.nodeId,
      type: this.type,
      floorId: this.floorId
    };
  }
}

module.exports = Exit;
