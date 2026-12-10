export interface BuildexTelemetryEvent {
  type: 'system_ready' | 'stage_update' | 'pipeline_complete' | 'pipeline_error' | 'studio_log';
  projectId?: string;
  runId?: string;
  capability: string;
  progress: number;
  message: string;
  timestamp: string;
}

type TelemetryHandler = (evt: BuildexTelemetryEvent) => void;

class BuildexTelemetryClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<TelemetryHandler>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.connect();
    }
  }

  private connect() {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      this.ws = new WebSocket(url);

      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as BuildexTelemetryEvent;
          this.listeners.forEach(fn => fn(parsed));
        } catch {
          // ignore malformed payload
        }
      };

      this.ws.onclose = () => {
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.ws?.close();
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 3000);
  }

  public subscribe(fn: TelemetryHandler): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

export const buildexTelemetry = new BuildexTelemetryClient();
