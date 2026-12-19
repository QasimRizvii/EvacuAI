/**
 * Real-Time SSE Event Broadcaster
 * Broadcasts emergency updates, hazard changes, and building verification events.
 */
class RealtimeService {
  constructor() {
    this.clients = new Set();
  }

  addClient(res) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const welcome = `event: connected\ndata: ${JSON.stringify({
      ok: true,
      timestamp: new Date().toISOString(),
      clients: this.clients.size + 1,
    })}\n\n`;
    res.write(welcome);

    this.clients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(heartbeat);
        this.clients.delete(res);
      }
    }, 25000);

    res.on('close', () => {
      clearInterval(heartbeat);
      this.clients.delete(res);
    });
  }

  broadcast(event, payload) {
    const data = `event: ${event}\ndata: ${JSON.stringify({
      ...payload,
      timestamp: new Date().toISOString(),
    })}\n\n`;
    for (const client of this.clients) {
      try {
        client.write(data);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  getClientCount() {
    return this.clients.size;
  }
}

module.exports = new RealtimeService();
