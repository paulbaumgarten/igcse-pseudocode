export type Severity = "error" | "warning";

export type Diagnostic = {
  line: number;
  column: number;
  severity: Severity;
  message: string;
};
