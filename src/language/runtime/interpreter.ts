import { StepEvent } from "../../types/trace";
import { ProgramNode, RoutineNode, StatementNode, ExprNode, LValueNode, TypeNode } from "../parser/ast";
import { RuntimeError } from "./errors";
import { Environment, RuntimeValue } from "./environment";
import { callBuiltin } from "./builtins";
import { InMemoryFileSystem } from "./file-system";
import { createStepCollector } from "./step-events";

type RunOptions = {
  inputLines?: string[];
  requestInput?: (variableName: string, line: number) => string;
};

type RunResult = {
  outputLines: string[];
  steps: StepEvent[];
  finalVariables: Record<string, unknown>;
};

type RuntimeContext = {
  env: Environment;
  files: InMemoryFileSystem;
  outputLines: string[];
  inputs: string[];
  inputIndex: number;
  requestInput?: (variableName: string, line: number) => string;
  procedures: Map<string, RoutineNode & { kind: "Procedure" }>;
  functions: Map<string, RoutineNode & { kind: "Function" }>;
  collector: ReturnType<typeof createStepCollector>;
  callDepth: number;
};

class ReturnSignal {
  constructor(public readonly value: RuntimeValue) {}
}

const scalarType = (name: "INTEGER" | "REAL" | "BOOLEAN" | "CHAR" | "STRING"): TypeNode => ({ kind: "ScalarType", name });

const truthy = (v: unknown): boolean => Boolean(v);

const diffEnv = (before: Record<string, unknown>, after: Record<string, unknown>): Record<string, { before: unknown; after: unknown }> => {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const diff: Record<string, { before: unknown; after: unknown }> = {};
  for (const key of keys) {
    const b = before[key];
    const a = after[key];
    if (JSON.stringify(b) !== JSON.stringify(a)) diff[key] = { before: b, after: a };
  }
  return diff;
};

const withStep = (ctx: RuntimeContext, line: number, statementKind: string, fn: () => void): void => {
  const before = ctx.env.snapshotFlat();
  fn();
  const after = ctx.env.snapshotFlat();
  const envDiff = diffEnv(before, after);
  ctx.collector.emit({ line, statementKind, envDiff, callDepth: ctx.callDepth });
};

const getArrayElement = (arr: RuntimeValue, indexes: number[]): RuntimeValue => {
  let cursor: unknown = arr;
  for (const idx of indexes) {
    if (!Array.isArray(cursor)) throw new Error("Not an array value");
    cursor = cursor[idx - 1];
  }
  return cursor as RuntimeValue;
};

const setArrayElement = (arr: RuntimeValue, indexes: number[], value: RuntimeValue): void => {
  let cursor: unknown = arr;
  for (let i = 0; i < indexes.length - 1; i += 1) {
    const idx = indexes[i] - 1;
    if (!Array.isArray(cursor)) throw new Error("Not an array value");
    cursor = cursor[idx];
  }
  const finalIndex = indexes[indexes.length - 1] - 1;
  if (!Array.isArray(cursor)) throw new Error("Not an array value");
  cursor[finalIndex] = value;
};

const evaluateExpr = (expr: ExprNode, ctx: RuntimeContext): RuntimeValue => {
  switch (expr.kind) {
    case "Literal":
      return expr.value;
    case "Variable":
      return ctx.env.get(expr.name).value;
    case "ArrayAccess": {
      const binding = ctx.env.get(expr.name);
      const indexes = expr.indexes.map((idx) => Number(evaluateExpr(idx, ctx)));
      return getArrayElement(binding.value, indexes);
    }
    case "Unary": {
      const right = evaluateExpr(expr.right, ctx);
      if (expr.op === "-") return -Number(right);
      return !truthy(right);
    }
    case "Binary": {
      const left = evaluateExpr(expr.left, ctx);
      const right = evaluateExpr(expr.right, ctx);
      switch (expr.op) {
        case "+":
          return Number(left) + Number(right);
        case "-":
          return Number(left) - Number(right);
        case "*":
          return Number(left) * Number(right);
        case "/":
          return Number(left) / Number(right);
        case "^":
          return Number(left) ** Number(right);
        case "=":
          return left === right;
        case "<>":
          return left !== right;
        case "<":
          return Number(left) < Number(right);
        case ">":
          return Number(left) > Number(right);
        case "<=":
          return Number(left) <= Number(right);
        case ">=":
          return Number(left) >= Number(right);
        case "AND":
          return truthy(left) && truthy(right);
        case "OR":
          return truthy(left) || truthy(right);
      }
      break;
    }
    case "CallExpr": {
      const args = expr.args.map((arg) => evaluateExpr(arg, ctx));
      const builtinResult = callBuiltin(expr.name, args, 0);
      if (builtinResult !== undefined) return builtinResult as RuntimeValue;

      const fn = ctx.functions.get(expr.name);
      if (!fn) throw new RuntimeError(`Unknown function '${expr.name}'`, 0);
      return executeFunction(fn, args, ctx);
    }
  }
  return 0;
};

const assignLValue = (target: LValueNode, value: RuntimeValue, ctx: RuntimeContext): void => {
  if (target.kind === "Variable") {
    ctx.env.assign(target.name, value);
    return;
  }
  const binding = ctx.env.get(target.name);
  const indexes = target.indexes.map((expr) => Number(evaluateExpr(expr, ctx)));
  const clone = structuredClone(binding.value);
  setArrayElement(clone, indexes, value);
  ctx.env.assign(target.name, clone);
};

const executeStatement = (stmt: StatementNode, ctx: RuntimeContext): void => {
  switch (stmt.kind) {
    case "DeclareStmt": {
      withStep(ctx, stmt.line, stmt.kind, () => {
        if (stmt.declaration.kind === "VarDecl") {
          ctx.env.define(stmt.declaration.name, true, stmt.declaration.varType);
        } else {
          const val = evaluateExpr(stmt.declaration.value, ctx);
          ctx.env.define(stmt.declaration.name, false, scalarType("INTEGER"), val);
        }
      });
      return;
    }
    case "Assign":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const value = evaluateExpr(stmt.expr, ctx);
        assignLValue(stmt.target, value, ctx);
      });
      return;
    case "Input":
      withStep(ctx, stmt.line, stmt.kind, () => {
        let next: string;
        if (ctx.inputIndex < ctx.inputs.length) {
          next = ctx.inputs[ctx.inputIndex] ?? "";
          ctx.inputIndex += 1;
        } else if (ctx.requestInput) {
          next = ctx.requestInput(stmt.name, stmt.line);
        } else {
          next = "";
        }
        ctx.env.assign(stmt.name, next);
      });
      return;
    case "Output":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const text = stmt.exprs.map((expr) => String(evaluateExpr(expr, ctx))).join(" ");
        ctx.outputLines.push(text);
      });
      return;
    case "If":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const condition = truthy(evaluateExpr(stmt.condition, ctx));
        if (condition) {
          for (const inner of stmt.thenBranch) executeStatement(inner, ctx);
        } else {
          for (const inner of stmt.elseBranch ?? []) executeStatement(inner, ctx);
        }
      });
      return;
    case "Case":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const value = evaluateExpr(stmt.expr, ctx);
        let matched = false;
        for (const arm of stmt.arms) {
          if (evaluateExpr(arm.matcher, ctx) === value) {
            matched = true;
            arm.body.forEach((inner) => executeStatement(inner, ctx));
            break;
          }
        }
        if (!matched) stmt.otherwise?.forEach((inner) => executeStatement(inner, ctx));
      });
      return;
    case "For":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const start = Number(evaluateExpr(stmt.start, ctx));
        const end = Number(evaluateExpr(stmt.end, ctx));
        const step = stmt.step ? Number(evaluateExpr(stmt.step, ctx)) : 1;
        if (step === 0) throw new RuntimeError("FOR step cannot be zero", stmt.line);
        for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
          ctx.env.assign(stmt.iterator, i);
          for (const inner of stmt.body) executeStatement(inner, ctx);
        }
      });
      return;
    case "While":
      withStep(ctx, stmt.line, stmt.kind, () => {
        while (truthy(evaluateExpr(stmt.condition, ctx))) {
          for (const inner of stmt.body) executeStatement(inner, ctx);
        }
      });
      return;
    case "Repeat":
      withStep(ctx, stmt.line, stmt.kind, () => {
        do {
          for (const inner of stmt.body) executeStatement(inner, ctx);
        } while (!truthy(evaluateExpr(stmt.until, ctx)));
      });
      return;
    case "Call":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const proc = ctx.procedures.get(stmt.name);
        if (!proc) throw new RuntimeError(`Unknown procedure '${stmt.name}'`, stmt.line);
        const args = stmt.args.map((arg) => evaluateExpr(arg, ctx));
        executeProcedure(proc, args, ctx);
      });
      return;
    case "Return":
      throw new ReturnSignal(evaluateExpr(stmt.expr, ctx));
    case "FileOpen":
      withStep(ctx, stmt.line, stmt.kind, () => {
        ctx.files.open(stmt.file, stmt.mode, stmt.line);
      });
      return;
    case "FileRead":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const readValue = ctx.files.read(stmt.file, stmt.line);
        ctx.env.assign(stmt.target, readValue);
      });
      return;
    case "FileWrite":
      withStep(ctx, stmt.line, stmt.kind, () => {
        const value = String(evaluateExpr(stmt.expr, ctx));
        ctx.files.write(stmt.file, value, stmt.line);
      });
      return;
    case "FileClose":
      withStep(ctx, stmt.line, stmt.kind, () => {
        ctx.files.close(stmt.file, stmt.line);
      });
      return;
  }
};

const bindRoutineArgs = (
  params: RoutineNode["params"],
  args: RuntimeValue[],
  ctx: RuntimeContext
): void => {
  if (params.length !== args.length) throw new RuntimeError("Argument count mismatch", 0);
  params.forEach((param, i) => {
    ctx.env.define(param.name, true, scalarType(param.paramType), args[i]);
  });
};

const executeProcedure = (
  procedure: RoutineNode & { kind: "Procedure" },
  args: RuntimeValue[],
  ctx: RuntimeContext
): void => {
  ctx.env.pushScope();
  ctx.callDepth += 1;
  bindRoutineArgs(procedure.params, args, ctx);
  for (const stmt of procedure.body) executeStatement(stmt, ctx);
  ctx.callDepth -= 1;
  ctx.env.popScope();
};

const executeFunction = (
  fn: RoutineNode & { kind: "Function" },
  args: RuntimeValue[],
  ctx: RuntimeContext
): RuntimeValue => {
  ctx.env.pushScope();
  ctx.callDepth += 1;
  bindRoutineArgs(fn.params, args, ctx);

  try {
    for (const stmt of fn.body) executeStatement(stmt, ctx);
  } catch (err) {
    ctx.callDepth -= 1;
    ctx.env.popScope();
    if (err instanceof ReturnSignal) return err.value;
    throw err;
  }

  ctx.callDepth -= 1;
  ctx.env.popScope();
  throw new RuntimeError(`Function '${fn.name}' did not RETURN`, fn.line);
};

export const interpret = (program: ProgramNode, options?: RunOptions): RunResult => {
  const collector = createStepCollector();
  const ctx: RuntimeContext = {
    env: new Environment(),
    files: new InMemoryFileSystem(),
    outputLines: [],
    inputs: options?.inputLines ?? [],
    inputIndex: 0,
    requestInput: options?.requestInput,
    procedures: new Map(),
    functions: new Map(),
    collector,
    callDepth: 0
  };

  for (const decl of program.declarations) {
    if (decl.kind === "VarDecl") {
      ctx.env.define(decl.name, true, decl.varType);
    } else {
      const value = evaluateExpr(decl.value, ctx);
      ctx.env.define(decl.name, false, scalarType("INTEGER"), value);
    }
  }

  for (const routine of program.routines) {
    if (routine.kind === "Procedure") ctx.procedures.set(routine.name, routine);
    else ctx.functions.set(routine.name, routine);
  }

  for (const stmt of program.statements) executeStatement(stmt, ctx);

  return {
    outputLines: ctx.outputLines,
    steps: collector.steps,
    finalVariables: ctx.env.snapshotFlat()
  };
};
