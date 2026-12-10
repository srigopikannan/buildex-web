export interface OrchestratorTelemetryEvent {
  type: 'stage_update' | 'pipeline_complete' | 'pipeline_error' | 'studio_log';
  projectId: string;
  runId?: string;
  capability:
    | 'Main AI Orchestrator'
    | 'Requirement Understanding'
    | 'Design Intelligence'
    | 'Architecture Planner'
    | 'Code Generation Engine'
    | 'Quality and Testing Engine'
    | 'AI Development Assistant';
  progress: number;
  message: string;
  timestamp: string;
}

export type TelemetrySubscriber = (event: OrchestratorTelemetryEvent) => void;

export const BUILDEX_CORE_CAPABILITIES = [
  {
    id: 'main_orchestrator',
    name: 'Main AI Orchestrator',
    role: 'Coordinates requirement intake, design intelligence, planning, generation, and validation end-to-end.'
  },
  {
    id: 'requirement_understanding',
    name: 'Requirement Understanding',
    role: 'Interprets natural-language prompts, URLs, screenshots, recordings, ZIP archives, and repositories.'
  },
  {
    id: 'design_intelligence',
    name: 'Design Intelligence',
    role: 'Recommends typography, palettes, UI style, UX interactions, and motion calibrated to the domain.'
  },
  {
    id: 'architecture_planner',
    name: 'Architecture Planner',
    role: 'Plans frontend routes, backend APIs, database schemas, authentication boundaries, and compatibility.'
  },
  {
    id: 'code_generation_engine',
    name: 'Code Generation Engine',
    role: 'Synthesizes full-stack source files, design tokens, components, interactive workflows, and tests.'
  },
  {
    id: 'quality_testing_engine',
    name: 'Quality and Testing Engine',
    role: 'Validates syntax, structure, responsive rules, accessibility, security hygiene, and fixes issues.'
  },
  {
    id: 'ai_development_assistant',
    name: 'AI Development Assistant',
    role: 'Assists in Development Studio with explanations, code edits, debugging, styling, and new pages.'
  }
] as const;

export class MainOrchestrator {
  private static instance: MainOrchestrator;
  private subscribers = new Set<TelemetrySubscriber>();

  private constructor() {}

  public static getInstance(): MainOrchestrator {
    if (!MainOrchestrator.instance) {
      MainOrchestrator.instance = new MainOrchestrator();
    }
    return MainOrchestrator.instance;
  }

  public subscribe(fn: TelemetrySubscriber): () => void {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  public emit(event: OrchestratorTelemetryEvent): void {
    for (const fn of this.subscribers) {
      try {
        fn(event);
      } catch (err) {
        console.error('[MainOrchestrator] Telemetry subscriber error:', err);
      }
    }
  }
}
