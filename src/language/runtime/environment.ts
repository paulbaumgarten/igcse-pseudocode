import { TypeNode } from "../parser/ast";

export type RuntimeValue = string | number | boolean | RuntimeValue[];

export type RuntimeBinding = {
  name: string;
  mutable: boolean;
  type: TypeNode;
  value: RuntimeValue;
};

const defaultScalar = (type: TypeNode): RuntimeValue => {
  if (type.kind !== "ScalarType") return [];
  switch (type.name) {
    case "INTEGER":
    case "REAL":
      return 0;
    case "BOOLEAN":
      return false;
    case "CHAR":
      return "\0";
    case "STRING":
      return "";
  }
};

const buildArray = (dimensions: Array<{ start: number; end: number }>, depth: number): RuntimeValue[] => {
  const { start, end } = dimensions[depth];
  const size = end - start + 1;
  const values = new Array(size);
  if (depth === dimensions.length - 1) {
    values.fill(null);
    return values;
  }
  for (let i = 0; i < size; i += 1) values[i] = buildArray(dimensions, depth + 1);
  return values;
};

const defaultValue = (type: TypeNode): RuntimeValue => {
  if (type.kind === "ScalarType") return defaultScalar(type);
  return buildArray(type.dimensions, 0);
};

export class Environment {
  private readonly stack: Map<string, RuntimeBinding>[] = [new Map()];

  pushScope(): void {
    this.stack.push(new Map());
  }

  popScope(): void {
    this.stack.pop();
  }

  define(name: string, mutable: boolean, type: TypeNode, value?: RuntimeValue): void {
    const scope = this.stack[this.stack.length - 1];
    scope.set(name, { name, mutable, type, value: value ?? defaultValue(type) });
  }

  get(name: string): RuntimeBinding {
    for (let i = this.stack.length - 1; i >= 0; i -= 1) {
      const found = this.stack[i].get(name);
      if (found) return found;
    }
    throw new Error(`Runtime binding not found: ${name}`);
  }

  assign(name: string, value: RuntimeValue): void {
    const binding = this.get(name);
    if (!binding.mutable) throw new Error(`Cannot assign to constant ${name}`);
    binding.value = value;
  }

  snapshotFlat(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const scope of this.stack) {
      for (const [name, binding] of scope.entries()) {
        out[name] = structuredClone(binding.value);
      }
    }
    return out;
  }
}
