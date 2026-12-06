import type { Response } from 'express';

class TableEventHub {
  private readonly channels = new Map<string, Set<Response>>();

  public subscribe(tableId: string, res: Response): () => void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    res.write(`event: connected\ndata: ${JSON.stringify({ tableId, ts: Date.now() })}\n\n`);

    if (!this.channels.has(tableId)) {
      this.channels.set(tableId, new Set());
    }
    this.channels.get(tableId)!.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 20000);

    return () => {
      clearInterval(heartbeat);
      const set = this.channels.get(tableId);
      if (set) {
        set.delete(res);
        if (set.size === 0) this.channels.delete(tableId);
      }
    };
  }

  public emit(tableId: string, eventName: string, payload: unknown): void {
    const listeners = this.channels.get(tableId);
    if (!listeners || listeners.size === 0) return;

    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of listeners) {
      try {
        res.write(frame);
      } catch {
        listeners.delete(res);
      }
    }
  }
}

export const tableHub = new TableEventHub();
