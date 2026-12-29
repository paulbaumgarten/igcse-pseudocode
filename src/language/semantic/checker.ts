import {
  DeclarationNode,
  ExprNode,
  ProgramNode,
  RoutineNode,
  StatementNode,
  TypeName,
  TypeNode
} from "../parser/ast";
import { SemanticError } from "./errors";
import { SymbolTable } from "./symbol-table";
import { equalsType, fromTypeNode, inferLiteralType, isNumeric, scalar, SemanticType, unknownType } from "./type-system";

type Scope = {
  symbols: SymbolTable;
  parent?: Scope;
};

const createScope = (parent?: Scope): Scope => ({ symbols: new SymbolTable(), parent });

const lookup = (scope: Scope, name: string) => {
  let cursor: Scope | undefined = scope;
  while (cursor) {
    const found = cursor.symbols.get(name);
    if (found) return found;
    cursor = cursor.parent;
  }
  return undefined;
};

const declare = (scope: Scope, name: string, kind: "variable" | "constant" | "procedure" | "function", type: SemanticType, line: number): void => {
  if (scope.symbols.has(name)) {
    throw new SemanticError(`'${name}' is already declared in this scope`, line, 1);
  }
  scope.symbols.set({ name, kind, type });
};

const checkArrayBounds = (type: TypeNode, line: number): void => {
  if (type.kind !== "ArrayType") return;
  for (const dim of type.dimensions) {
    if (dim.start > dim.end) throw new SemanticError("Array bound start cannot be greater than bound end", line, 1);
    if (dim.start < 1) throw new SemanticError("Array indices must be 1-based (start at 1 or greater)", line, 1);
  }
};

const resolveExprType = (expr: ExprNode, scope: Scope): SemanticType => {
  if (expr.kind === "Literal") return inferLiteralType(expr);

  if (expr.kind === "Variable") {
    const symbol = lookup(scope, expr.name);
    if (!symbol) throw new SemanticError(`variable '${expr.name}' used before DECLARE`, 1, 1);
    return symbol.type;
  }

  if (expr.kind === "ArrayAccess") {
    const symbol = lookup(scope, expr.name);
    if (!symbol) throw new SemanticError(`array '${expr.name}' used before DECLARE`, 1, 1);
    if (symbol.type.kind !== "Array") throw new SemanticError(`'${expr.name}' is not an array`, 1, 1);
    for (const indexExpr of expr.indexes) {
      const indexType = resolveExprType(indexExpr, scope);
      if (!(indexType.kind === "Scalar" && indexType.name === "INTEGER")) {
        throw new SemanticError("Array indices must be INTEGER", 1, 1);
      }
    }
    return scalar(symbol.type.elementType);
  }

  if (expr.kind === "CallExpr") {
    const builtins: Record<string, TypeName> = {
      LENGTH: "INTEGER",
      LCASE: "STRING",
      UCASE: "STRING",
      SUBSTRING: "STRING",
      DIV: "INTEGER",
      MOD: "INTEGER"
    };

    if (expr.name in builtins) return scalar(builtins[expr.name]);

    const symbol = lookup(scope, expr.name);
    if (!symbol) throw new SemanticError(`function '${expr.name}' is not declared`, 1, 1);
    if (symbol.kind !== "function") throw new SemanticError(`'${expr.name}' is not a FUNCTION`, 1, 1);
    if (!symbol.returnType) return unknownType();
    return scalar(symbol.returnType);
  }

  if (expr.kind === "Unary") {
    const rightType = resolveExprType(expr.right, scope);
    if (expr.op === "-") {
      if (!isNumeric(rightType)) throw new SemanticError("Unary - requires numeric expression", 1, 1);
      return rightType;
    }
    return scalar("BOOLEAN");
  }

  if (expr.kind === "Binary") {
    const left = resolveExprType(expr.left, scope);
    const right = resolveExprType(expr.right, scope);

    if (["+", "-", "*", "/", "^"].includes(expr.op)) {
      if (!isNumeric(left) || !isNumeric(right)) throw new SemanticError(`Operator ${expr.op} requires numeric operands`, 1, 1);
      if (expr.op === "/") return scalar("REAL");
      return left.kind === "Scalar" && left.name === "REAL" ? left : right;
    }

    if (["AND", "OR"].includes(expr.op)) {
      if (!(left.kind === "Scalar" && left.name === "BOOLEAN" && right.kind === "Scalar" && right.name === "BOOLEAN")) {
        throw new SemanticError(`Operator ${expr.op} requires BOOLEAN operands`, 1, 1);
      }
      return scalar("BOOLEAN");
    }

    if (["=", "<>", "<", ">", "<=", ">="].includes(expr.op)) {
      if (!equalsType(left, right)) throw new SemanticError(`Cannot compare incompatible types with ${expr.op}`, 1, 1);
      return scalar("BOOLEAN");
    }
  }

  return unknownType();
};

const processDeclaration = (decl: DeclarationNode, scope: Scope): void => {
  if (decl.kind === "VarDecl") {
    checkArrayBounds(decl.varType, decl.line);
    declare(scope, decl.name, "variable", fromTypeNode(decl.varType), decl.line);
    return;
  }
  const valueType = resolveExprType(decl.value, scope);
  declare(scope, decl.name, "constant", valueType, decl.line);
};

const checkAssignment = (stmt: StatementNode & { kind: "Assign" }, scope: Scope): void => {
  const symbol = lookup(scope, stmt.target.name);
  if (!symbol) throw new SemanticError(`variable '${stmt.target.name}' used before DECLARE`, stmt.line, 1);
  if (symbol.kind === "constant") throw new SemanticError(`Cannot assign to constant '${stmt.target.name}'`, stmt.line, 1);

  const targetType = stmt.target.kind === "ArrayAccess" ? scalar((symbol.type.kind === "Array" ? symbol.type.elementType : "INTEGER") as TypeName) : symbol.type;
  const exprType = resolveExprType(stmt.expr, scope);
  if (!equalsType(targetType, exprType)) {
    throw new SemanticError(`Type mismatch in assignment to '${stmt.target.name}'`, stmt.line, 1);
  }
};

const checkStatement = (stmt: StatementNode, scope: Scope, currentFunction?: RoutineNode & { kind: "Function" }): void => {
  switch (stmt.kind) {
    case "DeclareStmt":
      processDeclaration(stmt.declaration, scope);
      return;
    case "Assign":
      checkAssignment(stmt, scope);
      return;
    case "Input": {
      const symbol = lookup(scope, stmt.name);
      if (!symbol) throw new SemanticError(`variable '${stmt.name}' used before DECLARE`, stmt.line, 1);
      return;
    }
    case "Output":
      stmt.exprs.forEach((expr) => resolveExprType(expr, scope));
      return;
    case "If":
      resolveExprType(stmt.condition, scope);
      stmt.thenBranch.forEach((s) => checkStatement(s, createScope(scope), currentFunction));
      stmt.elseBranch?.forEach((s) => checkStatement(s, createScope(scope), currentFunction));
      return;
    case "Case":
      resolveExprType(stmt.expr, scope);
      stmt.arms.forEach((arm) => {
        resolveExprType(arm.matcher, scope);
        arm.body.forEach((s) => checkStatement(s, createScope(scope), currentFunction));
      });
      stmt.otherwise?.forEach((s) => checkStatement(s, createScope(scope), currentFunction));
      return;
    case "For": {
      const symbol = lookup(scope, stmt.iterator);
      if (!symbol) throw new SemanticError(`variable '${stmt.iterator}' used before DECLARE`, stmt.line, 1);
      if (!(symbol.type.kind === "Scalar" && symbol.type.name === "INTEGER")) {
        throw new SemanticError("FOR iterator must be INTEGER", stmt.line, 1);
      }
      resolveExprType(stmt.start, scope);
      resolveExprType(stmt.end, scope);
      stmt.step && resolveExprType(stmt.step, scope);
      stmt.body.forEach((s) => checkStatement(s, createScope(scope), currentFunction));
      return;
    }
    case "While":
      resolveExprType(stmt.condition, scope);
      stmt.body.forEach((s) => checkStatement(s, createScope(scope), currentFunction));
      return;
    case "Repeat":
      stmt.body.forEach((s) => checkStatement(s, createScope(scope), currentFunction));
      resolveExprType(stmt.until, scope);
      return;
    case "Call": {
      const symbol = lookup(scope, stmt.name);
      if (!symbol) throw new SemanticError(`procedure '${stmt.name}' is not declared`, stmt.line, 1);
      if (symbol.kind !== "procedure") throw new SemanticError(`'${stmt.name}' is not a PROCEDURE`, stmt.line, 1);
      stmt.args.forEach((arg) => resolveExprType(arg, scope));
      return;
    }
    case "Return":
      if (!currentFunction) throw new SemanticError("RETURN can only be used inside FUNCTION", stmt.line, 1);
      resolveExprType(stmt.expr, scope);
      return;
    case "FileOpen":
    case "FileClose":
      return;
    case "FileRead": {
      const symbol = lookup(scope, stmt.target);
      if (!symbol) throw new SemanticError(`variable '${stmt.target}' used before DECLARE`, stmt.line, 1);
      return;
    }
    case "FileWrite":
      resolveExprType(stmt.expr, scope);
      return;
  }
};

export const checkSemantics = (program: ProgramNode): void => {
  const globalScope = createScope();

  for (const decl of program.declarations) processDeclaration(decl, globalScope);

  for (const routine of program.routines) {
    if (routine.kind === "Procedure") {
      declare(globalScope, routine.name, "procedure", unknownType(), routine.line);
    } else {
      declare(globalScope, routine.name, "function", scalar(routine.returns), routine.line);
      const symbol = globalScope.symbols.get(routine.name);
      if (symbol) symbol.returnType = routine.returns;
    }
  }

  for (const routine of program.routines) {
    const routineScope = createScope(globalScope);
    for (const param of routine.params) {
      declare(routineScope, param.name, "variable", scalar(param.paramType), routine.line);
    }

    const functionNode = routine.kind === "Function" ? routine : undefined;
    for (const stmt of routine.body) checkStatement(stmt, routineScope, functionNode);
  }

  for (const stmt of program.statements) checkStatement(stmt, globalScope);
};
