import { Diagnostic } from "../types/diagnostics";
import { StepEvent } from "../types/trace";
import { LexError } from "./lexer/errors";
import { lex } from "./lexer/lexer";
import { ParseError } from "./parser/errors";
import { parse } from "./parser/parser";
import { RuntimeError } from "./runtime/errors";
import { interpret } from "./runtime/interpreter";
import { SemanticError } from "./semantic/errors";
import { checkSemantics } from "./semantic/checker";

export type CompileResult =
  | { ok: true; diagnostics: []; program: ReturnType<typeof parse> }
  | { ok: false; diagnostics: Diagnostic[] };

export type RunResult =
  | { ok: true; diagnostics: []; outputLines: string[]; steps: StepEvent[]; finalVariables: Record<string, unknown> }
  | { ok: false; diagnostics: Diagnostic[] };

type RunProgramOptions = {
  input?: string;
  requestInput?: (variableName: string, line: number) => string;
};

const toDiagnostic = (error: unknown): Diagnostic => {
  if (error instanceof LexError || error instanceof ParseError || error instanceof SemanticError) {
    return { line: error.line, column: error.column, severity: "error", message: error.message };
  }
  if (error instanceof RuntimeError) {
    return { line: Math.max(1, error.line), column: 1, severity: "error", message: error.message };
  }
  return { line: 1, column: 1, severity: "error", message: "Unknown error" };
};

export const compile = (code: string): CompileResult => {
  try {
    const tokens = lex(code);
    const program = parse(tokens);
    checkSemantics(program);
    return { ok: true, diagnostics: [], program };
  } catch (error) {
    return { ok: false, diagnostics: [toDiagnostic(error)] };
  }
};

export const runProgram = (code: string, options?: RunProgramOptions): RunResult => {
  const compiled = compile(code);
  if (!compiled.ok) return compiled;

  try {
    const input = options?.input ?? "";
    const result = interpret(compiled.program, {
      inputLines: input.length > 0 ? input.split("\n") : [],
      requestInput: options?.requestInput
    });
    return {
      ok: true,
      diagnostics: [],
      outputLines: result.outputLines,
      steps: result.steps,
      finalVariables: result.finalVariables
    };
  } catch (error) {
    return { ok: false, diagnostics: [toDiagnostic(error)] };
  }
};
