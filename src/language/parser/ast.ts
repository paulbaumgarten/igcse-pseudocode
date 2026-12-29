export type TypeName = "INTEGER" | "REAL" | "BOOLEAN" | "CHAR" | "STRING";

export type TypeNode =
  | { kind: "ScalarType"; name: TypeName }
  | { kind: "ArrayType"; dimensions: Array<{ start: number; end: number }>; elementType: TypeName };

export type ProgramNode = {
  kind: "Program";
  declarations: DeclarationNode[];
  routines: RoutineNode[];
  statements: StatementNode[];
};

export type DeclarationNode =
  | { kind: "VarDecl"; name: string; varType: TypeNode; line: number }
  | { kind: "ConstDecl"; name: string; value: ExprNode; line: number };

export type ParamNode = {
  name: string;
  paramType: TypeName;
};

export type RoutineNode =
  | { kind: "Procedure"; name: string; params: ParamNode[]; body: StatementNode[]; line: number }
  | {
      kind: "Function";
      name: string;
      params: ParamNode[];
      returns: TypeName;
      body: StatementNode[];
      line: number;
    };

export type StatementNode =
  | { kind: "Assign"; target: LValueNode; expr: ExprNode; line: number }
  | { kind: "Input"; name: string; line: number }
  | { kind: "Output"; exprs: ExprNode[]; line: number }
  | { kind: "If"; condition: ExprNode; thenBranch: StatementNode[]; elseBranch?: StatementNode[]; line: number }
  | { kind: "Case"; expr: ExprNode; arms: CaseArm[]; otherwise?: StatementNode[]; line: number }
  | {
      kind: "For";
      iterator: string;
      start: ExprNode;
      end: ExprNode;
      step?: ExprNode;
      body: StatementNode[];
      line: number;
    }
  | { kind: "While"; condition: ExprNode; body: StatementNode[]; line: number }
  | { kind: "Repeat"; body: StatementNode[]; until: ExprNode; line: number }
  | { kind: "Call"; name: string; args: ExprNode[]; line: number }
  | { kind: "Return"; expr: ExprNode; line: number }
  | { kind: "FileOpen"; file: string; mode: "READ" | "WRITE" | "APPEND"; line: number }
  | { kind: "FileRead"; file: string; target: string; line: number }
  | { kind: "FileWrite"; file: string; expr: ExprNode; line: number }
  | { kind: "FileClose"; file: string; line: number }
  | { kind: "DeclareStmt"; declaration: DeclarationNode; line: number };

export type CaseArm = {
  matcher: ExprNode;
  body: StatementNode[];
};

export type LValueNode =
  | { kind: "Variable"; name: string }
  | { kind: "ArrayAccess"; name: string; indexes: ExprNode[] };

export type ExprNode =
  | { kind: "Literal"; value: string | number | boolean }
  | { kind: "Variable"; name: string }
  | { kind: "ArrayAccess"; name: string; indexes: ExprNode[] }
  | { kind: "CallExpr"; name: string; args: ExprNode[] }
  | { kind: "Unary"; op: "-" | "NOT"; right: ExprNode }
  | {
      kind: "Binary";
      op: "+" | "-" | "*" | "/" | "^" | "=" | "<>" | "<" | ">" | "<=" | ">=" | "AND" | "OR";
      left: ExprNode;
      right: ExprNode;
    };
