const clients = new Set();
const recentEvents = [];
const MAX_RECENT_EVENTS = 25;

export function addSseClient(res) {
  clients.add(res);
  return () => {
    clients.delete(res);
  };
}

export function getConnectedClientCount() {
  return clients.size;
}

export function getRecentEvents() {
  return [...recentEvents];
}

export function publishEvent(type, payload) {
  const event = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    payload,
    receivedAt: new Date().toISOString()
  };

  recentEvents.unshift(event);
  if (recentEvents.length > MAX_RECENT_EVENTS) {
    recentEvents.length = MAX_RECENT_EVENTS;
  }

  const serialized = `event: ${type}\ndata: ${JSON.stringify(event)}\n\n`;
  for (const client of clients) {
    try {
      client.write(serialized);
    } catch {
      clients.delete(client);
    }
  }

  return event;
}
