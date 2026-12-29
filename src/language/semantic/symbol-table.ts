import { TypeName } from "../parser/ast";
import { SemanticType } from "./type-system";

export type SymbolKind = "variable" | "constant" | "procedure" | "function";

export type SymbolRecord = {
  name: string;
  kind: SymbolKind;
  type: SemanticType;
  params?: TypeName[];
  returnType?: TypeName;
};

export class SymbolTable {
  private readonly symbols = new Map<string, SymbolRecord>();

  has(name: string): boolean {
    return this.symbols.has(name);
  }

  set(record: SymbolRecord): void {
    this.symbols.set(record.name, record);
  }

  get(name: string): SymbolRecord | undefined {
    return this.symbols.get(name);
  }

  entries(): SymbolRecord[] {
    return Array.from(this.symbols.values());
  }
}
