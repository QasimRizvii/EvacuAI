/**
 * Edge Model
 */
class Edge {
  constructor({ id, from, to, distance = 1, travelTime = 1, blocked = false, bidirectional = true }) {
    this.id = id;
    this.from = from;
    this.to = to;
    this.distance = Number(distance) || 1;
    this.travelTime = Number(travelTime) || 1;
    this.blocked = Boolean(blocked);
    this.bidirectional = bidirectional !== false;
  }

  toJSON() {
    return {
      id: this.id,
      from: this.from,
      to: this.to,
      distance: this.distance,
      travelTime: this.travelTime,
      blocked: this.blocked,
      bidirectional: this.bidirectional
    };
  }
}

module.exports = Edge;
