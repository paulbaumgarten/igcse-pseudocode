import { ExprNode, TypeName, TypeNode } from "../parser/ast";

export type SemanticType =
  | { kind: "Scalar"; name: TypeName }
  | { kind: "Array"; dimensions: number; elementType: TypeName }
  | { kind: "Unknown" };

export const scalar = (name: TypeName): SemanticType => ({ kind: "Scalar", name });
export const unknownType = (): SemanticType => ({ kind: "Unknown" });

export const fromTypeNode = (type: TypeNode): SemanticType => {
  if (type.kind === "ScalarType") return scalar(type.name);
  return { kind: "Array", dimensions: type.dimensions.length, elementType: type.elementType };
};

export const equalsType = (a: SemanticType, b: SemanticType): boolean => {
  if (a.kind === "Unknown" || b.kind === "Unknown") return true;
  if (a.kind !== b.kind) return false;
  if (a.kind === "Scalar" && b.kind === "Scalar") return a.name === b.name;
  if (a.kind === "Array" && b.kind === "Array") return a.elementType === b.elementType && a.dimensions === b.dimensions;
  return false;
};

export const isNumeric = (type: SemanticType): boolean =>
  type.kind === "Scalar" && (type.name === "INTEGER" || type.name === "REAL");

export const inferLiteralType = (expr: ExprNode): SemanticType => {
  if (expr.kind !== "Literal") return unknownType();
  if (typeof expr.value === "boolean") return scalar("BOOLEAN");
  if (typeof expr.value === "number") return Number.isInteger(expr.value) ? scalar("INTEGER") : scalar("REAL");
  if (typeof expr.value === "string") return expr.value.length === 1 ? scalar("CHAR") : scalar("STRING");
  return unknownType();
};
