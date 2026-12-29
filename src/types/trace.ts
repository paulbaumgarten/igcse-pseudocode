export type Primitive = string | number | boolean | null;

export type TraceValue = Primitive | Primitive[];

export type StepEvent = {
  step: number;
  line: number;
  statementKind: string;
  envDiff: Record<string, { before: unknown; after: unknown }>;
  outputChunk?: string;
  callDepth: number;
  timestamp: number;
};
