import { Token } from "../lexer/tokens";
import { ParseError } from "./errors";
import {
  CaseArm,
  DeclarationNode,
  ExprNode,
  LValueNode,
  ParamNode,
  ProgramNode,
  RoutineNode,
  StatementNode,
  TypeName,
  TypeNode
} from "./ast";

const SCALAR_TYPES = new Set<TypeName>(["INTEGER", "REAL", "BOOLEAN", "CHAR", "STRING"]);

export class Parser {
  private current = 0;

  constructor(private readonly tokens: Token[]) {}

  parseProgram(): ProgramNode {
    const declarations: DeclarationNode[] = [];
    const routines: RoutineNode[] = [];
    const statements: StatementNode[] = [];

    this.skipNewlines();
    while (!this.isAtEnd()) {
      if (this.matchKeyword("DECLARE")) {
        declarations.push(this.parseDeclareAfterKeyword(this.previous().line));
      } else if (this.matchKeyword("CONSTANT")) {
        declarations.push(this.parseConstantAfterKeyword(this.previous().line));
      } else if (this.matchKeyword("PROCEDURE")) {
        routines.push(this.parseProcedure(this.previous().line));
      } else if (this.matchKeyword("FUNCTION")) {
        routines.push(this.parseFunction(this.previous().line));
      } else {
        statements.push(this.parseStatement());
      }
      this.skipNewlines();
    }

    return { kind: "Program", declarations, routines, statements };
  }

  private parseStatement(): StatementNode {
    this.skipNewlines();
    const token = this.peek();

    if (this.matchKeyword("DECLARE")) {
      const line = this.previous().line;
      return { kind: "DeclareStmt", declaration: this.parseDeclareAfterKeyword(line), line };
    }

    if (this.matchKeyword("INPUT")) {
      const line = this.previous().line;
      const name = this.consume("IDENTIFIER", "Expected identifier after INPUT").lexeme;
      return { kind: "Input", name, line };
    }

    if (this.matchKeyword("OUTPUT")) {
      const line = this.previous().line;
      const exprs: ExprNode[] = [this.parseExpression()];
      while (this.match("COMMA")) exprs.push(this.parseExpression());
      return { kind: "Output", exprs, line };
    }

    if (this.matchKeyword("IF")) return this.parseIf(this.previous().line);
    if (this.matchKeyword("CASE")) return this.parseCase(this.previous().line);
    if (this.matchKeyword("FOR")) return this.parseFor(this.previous().line);
    if (this.matchKeyword("WHILE")) return this.parseWhile(this.previous().line);
    if (this.matchKeyword("REPEAT")) return this.parseRepeat(this.previous().line);

    if (this.matchKeyword("CALL")) {
      const line = this.previous().line;
      const name = this.consume("IDENTIFIER", "Expected procedure name after CALL").lexeme;
      const args = this.parseCallArgs();
      return { kind: "Call", name, args, line };
    }

    if (this.matchKeyword("RETURN")) {
      const line = this.previous().line;
      return { kind: "Return", expr: this.parseExpression(), line };
    }

    if (this.matchKeyword("OPENFILE")) {
      const line = this.previous().line;
      const file = this.consume("STRING", "Expected file name string").lexeme;
      this.consumeKeyword("FOR", "Expected FOR in OPENFILE statement");
      const mode = this.consumeKeywordAny(["READ", "WRITE", "APPEND"], "Expected READ/WRITE/APPEND mode");
      return { kind: "FileOpen", file, mode, line };
    }

    if (this.matchKeyword("READFILE")) {
      const line = this.previous().line;
      const file = this.consume("STRING", "Expected file name string").lexeme;
      this.consume("COMMA", "Expected comma after file name");
      const target = this.consume("IDENTIFIER", "Expected variable name for READFILE target").lexeme;
      return { kind: "FileRead", file, target, line };
    }

    if (this.matchKeyword("WRITEFILE")) {
      const line = this.previous().line;
      const file = this.consume("STRING", "Expected file name string").lexeme;
      this.consume("COMMA", "Expected comma after file name");
      const expr = this.parseExpression();
      return { kind: "FileWrite", file, expr, line };
    }

    if (this.matchKeyword("CLOSEFILE")) {
      const line = this.previous().line;
      const file = this.consume("STRING", "Expected file name string").lexeme;
      return { kind: "FileClose", file, line };
    }

    if (token.type === "IDENTIFIER") {
      const line = token.line;
      const target = this.parseLValue();
      this.consume("ASSIGN", "Expected <- for assignment");
      const expr = this.parseExpression();
      return { kind: "Assign", target, expr, line };
    }

    throw this.error(token, `Unexpected token '${token.lexeme}'`);
  }

  private parseDeclareAfterKeyword(line: number): DeclarationNode {
    const name = this.consume("IDENTIFIER", "Expected identifier after DECLARE").lexeme;
    this.consume("COLON", "Expected : in DECLARE statement");

    if (this.matchKeyword("ARRAY")) {
      this.consume("LBRACKET", "Expected [ after ARRAY");
      const dimensions: Array<{ start: number; end: number }> = [];
      do {
        const start = this.consumeNumber("Expected array bound start");
        this.consume("COLON", "Expected : between array bounds");
        const end = this.consumeNumber("Expected array bound end");
        dimensions.push({ start, end });
      } while (this.match("COMMA"));
      this.consume("RBRACKET", "Expected ] after array bounds");
      this.consumeKeyword("OF", "Expected OF in array declaration");
      const elementType = this.consumeType();
      return {
        kind: "VarDecl",
        name,
        varType: { kind: "ArrayType", dimensions, elementType },
        line
      };
    }

    const scalarType = this.consumeType();
    return {
      kind: "VarDecl",
      name,
      varType: { kind: "ScalarType", name: scalarType },
      line
    };
  }

  private parseConstantAfterKeyword(line: number): DeclarationNode {
    const name = this.consume("IDENTIFIER", "Expected constant name").lexeme;
    this.consume("EQ", "Expected = in CONSTANT declaration");
    return { kind: "ConstDecl", name, value: this.parseExpression(), line };
  }

  private parseProcedure(line: number): RoutineNode {
    const name = this.consume("IDENTIFIER", "Expected procedure name").lexeme;
    const params = this.parseParams();
    this.skipNewlines();
    const body = this.parseBlock(["ENDPROCEDURE"]);
    this.consumeKeyword("ENDPROCEDURE", "Expected ENDPROCEDURE");
    return { kind: "Procedure", name, params, body, line };
  }

  private parseFunction(line: number): RoutineNode {
    const name = this.consume("IDENTIFIER", "Expected function name").lexeme;
    const params = this.parseParams();
    this.consumeKeyword("RETURNS", "Expected RETURNS in function");
    const returns = this.consumeType();
    this.skipNewlines();
    const body = this.parseBlock(["ENDFUNCTION"]);
    this.consumeKeyword("ENDFUNCTION", "Expected ENDFUNCTION");
    return { kind: "Function", name, params, returns, body, line };
  }

  private parseParams(): ParamNode[] {
    this.consume("LPAREN", "Expected ( for parameter list");
    const params: ParamNode[] = [];
    if (!this.check("RPAREN")) {
      do {
        const name = this.consume("IDENTIFIER", "Expected parameter name").lexeme;
        this.consume("COLON", "Expected : after parameter name");
        const paramType = this.consumeType();
        params.push({ name, paramType });
      } while (this.match("COMMA"));
    }
    this.consume("RPAREN", "Expected ) after parameter list");
    return params;
  }

  private parseBlock(endKeywords: string[]): StatementNode[] {
    const statements: StatementNode[] = [];
    this.skipNewlines();
    while (!this.isAtEnd() && !(this.peek().type === "KEYWORD" && endKeywords.includes(this.peek().lexeme))) {
      statements.push(this.parseStatement());
      this.skipNewlines();
    }
    return statements;
  }

  private parseIf(line: number): StatementNode {
    const condition = this.parseExpression();
    this.consumeKeyword("THEN", "Expected THEN in IF statement");
    this.skipNewlines();
    const thenBranch = this.parseBlock(["ELSE", "ENDIF"]);
    let elseBranch: StatementNode[] | undefined;
    if (this.matchKeyword("ELSE")) {
      this.skipNewlines();
      elseBranch = this.parseBlock(["ENDIF"]);
    }
    this.consumeKeyword("ENDIF", "Expected ENDIF to close IF block");
    return { kind: "If", condition, thenBranch, elseBranch, line };
  }

  private parseCase(line: number): StatementNode {
    this.consumeKeyword("OF", "Expected OF after CASE");
    const expr = this.parseExpression();
    this.skipNewlines();
    const arms: CaseArm[] = [];
    let otherwise: StatementNode[] | undefined;

    while (!this.isAtEnd() && !this.checkKeyword("ENDCASE")) {
      if (this.matchKeyword("OTHERWISE")) {
        otherwise = [this.parseStatement()];
        this.skipNewlines();
        continue;
      }

      const matcher = this.parseExpression();
      this.consume("COLON", "Expected : in CASE arm");
      const body = [this.parseStatement()];
      arms.push({ matcher, body });
      this.skipNewlines();
    }

    this.consumeKeyword("ENDCASE", "Expected ENDCASE");
    return { kind: "Case", expr, arms, otherwise, line };
  }

  private parseFor(line: number): StatementNode {
    const iterator = this.consume("IDENTIFIER", "Expected loop variable").lexeme;
    this.consume("ASSIGN", "Expected <- in FOR loop");
    const start = this.parseExpression();
    this.consumeKeyword("TO", "Expected TO in FOR loop");
    const end = this.parseExpression();
    let step: ExprNode | undefined;
    if (this.matchKeyword("STEP")) step = this.parseExpression();
    this.skipNewlines();
    const body = this.parseBlock(["NEXT"]);
    this.consumeKeyword("NEXT", "Expected NEXT to close FOR loop");
    this.consume("IDENTIFIER", "Expected loop variable after NEXT");
    return { kind: "For", iterator, start, end, step, body, line };
  }

  private parseWhile(line: number): StatementNode {
    const condition = this.parseExpression();
    this.consumeKeyword("DO", "Expected DO in WHILE loop");
    this.skipNewlines();
    const body = this.parseBlock(["ENDWHILE"]);
    this.consumeKeyword("ENDWHILE", "Expected ENDWHILE");
    return { kind: "While", condition, body, line };
  }

  private parseRepeat(line: number): StatementNode {
    this.skipNewlines();
    const body = this.parseBlock(["UNTIL"]);
    this.consumeKeyword("UNTIL", "Expected UNTIL to close REPEAT loop");
    const until = this.parseExpression();
    return { kind: "Repeat", body, until, line };
  }

  private parseCallArgs(): ExprNode[] {
    this.consume("LPAREN", "Expected ( after routine name");
    const args: ExprNode[] = [];
    if (!this.check("RPAREN")) {
      do args.push(this.parseExpression()); while (this.match("COMMA"));
    }
    this.consume("RPAREN", "Expected ) after arguments");
    return args;
  }

  private parseLValue(): LValueNode {
    const name = this.consume("IDENTIFIER", "Expected identifier").lexeme;
    if (!this.match("LBRACKET")) return { kind: "Variable", name };

    const indexes: ExprNode[] = [];
    do indexes.push(this.parseExpression()); while (this.match("COMMA"));
    this.consume("RBRACKET", "Expected ] after array index");
    return { kind: "ArrayAccess", name, indexes };
  }

  private parseExpression(): ExprNode {
    return this.parseOr();
  }

  private parseOr(): ExprNode {
    let expr = this.parseAnd();
    while (this.matchKeyword("OR")) {
      const right = this.parseAnd();
      expr = { kind: "Binary", op: "OR", left: expr, right };
    }
    return expr;
  }

  private parseAnd(): ExprNode {
    let expr = this.parseEquality();
    while (this.matchKeyword("AND")) {
      const right = this.parseEquality();
      expr = { kind: "Binary", op: "AND", left: expr, right };
    }
    return expr;
  }

  private parseEquality(): ExprNode {
    let expr = this.parseComparison();
    while (this.match("EQ") || this.match("NEQ")) {
      const op = this.previous().type === "EQ" ? "=" : "<>";
      const right = this.parseComparison();
      expr = { kind: "Binary", op, left: expr, right };
    }
    return expr;
  }

  private parseComparison(): ExprNode {
    let expr = this.parseTerm();
    while (this.match("LT") || this.match("GT") || this.match("LTE") || this.match("GTE")) {
      const previous = this.previous();
      const op =
        previous.type === "LT"
          ? "<"
          : previous.type === "GT"
            ? ">"
            : previous.type === "LTE"
              ? "<="
              : ">=";
      const right = this.parseTerm();
      expr = { kind: "Binary", op, left: expr, right };
    }
    return expr;
  }

  private parseTerm(): ExprNode {
    let expr = this.parseFactor();
    while (this.match("PLUS") || this.match("MINUS")) {
      const op = this.previous().type === "PLUS" ? "+" : "-";
      const right = this.parseFactor();
      expr = { kind: "Binary", op, left: expr, right };
    }
    return expr;
  }

  private parseFactor(): ExprNode {
    let expr = this.parsePower();
    while (this.match("STAR") || this.match("SLASH")) {
      const op = this.previous().type === "STAR" ? "*" : "/";
      const right = this.parsePower();
      expr = { kind: "Binary", op, left: expr, right };
    }
    return expr;
  }

  private parsePower(): ExprNode {
    let expr = this.parseUnary();
    while (this.match("CARET")) {
      const right = this.parseUnary();
      expr = { kind: "Binary", op: "^", left: expr, right };
    }
    return expr;
  }

  private parseUnary(): ExprNode {
    if (this.match("MINUS")) return { kind: "Unary", op: "-", right: this.parseUnary() };
    if (this.matchKeyword("NOT")) return { kind: "Unary", op: "NOT", right: this.parseUnary() };
    return this.parsePrimary();
  }

  private parsePrimary(): ExprNode {
    if (this.match("NUMBER")) {
      const raw = this.previous().lexeme;
      return { kind: "Literal", value: raw.includes(".") ? Number(raw) : Number.parseInt(raw, 10) };
    }

    if (this.match("STRING")) return { kind: "Literal", value: this.previous().lexeme };
    if (this.match("CHAR")) return { kind: "Literal", value: this.previous().lexeme };

    if (this.matchKeyword("TRUE")) return { kind: "Literal", value: true };
    if (this.matchKeyword("FALSE")) return { kind: "Literal", value: false };

    if (this.match("LPAREN")) {
      const expr = this.parseExpression();
      this.consume("RPAREN", "Expected ) after expression");
      return expr;
    }

    if (this.match("IDENTIFIER") || this.matchBuiltinCallKeyword()) {
      const name = this.previous().lexeme;
      if (this.match("LPAREN")) {
        const args: ExprNode[] = [];
        if (!this.check("RPAREN")) {
          do args.push(this.parseExpression()); while (this.match("COMMA"));
        }
        this.consume("RPAREN", "Expected ) after function arguments");
        return { kind: "CallExpr", name, args };
      }
      if (this.match("LBRACKET")) {
        const indexes: ExprNode[] = [];
        do indexes.push(this.parseExpression()); while (this.match("COMMA"));
        this.consume("RBRACKET", "Expected ] after array index");
        return { kind: "ArrayAccess", name, indexes };
      }
      return { kind: "Variable", name };
    }

    throw this.error(this.peek(), "Expected expression");
  }

  private matchBuiltinCallKeyword(): boolean {
    if (this.peek().type !== "KEYWORD") return false;
    const valid = ["DIV", "MOD", "LENGTH", "LCASE", "UCASE", "SUBSTRING"];
    if (!valid.includes(this.peek().lexeme)) return false;
    this.advance();
    return true;
  }

  private consumeType(): TypeName {
    const token = this.consume("KEYWORD", "Expected type name");
    if (!SCALAR_TYPES.has(token.lexeme as TypeName)) {
      throw this.error(token, `Expected type name but got '${token.lexeme}'`);
    }
    return token.lexeme as TypeName;
  }

  private consumeNumber(message: string): number {
    const token = this.consume("NUMBER", message);
    return Number.parseInt(token.lexeme, 10);
  }

  private consumeKeyword(keyword: string, message: string): Token {
    if (this.checkKeyword(keyword)) return this.advance();
    throw this.error(this.peek(), message);
  }

  private consumeKeywordAny(keywords: string[], message: string): "READ" | "WRITE" | "APPEND" {
    if (this.peek().type === "KEYWORD" && keywords.includes(this.peek().lexeme)) {
      return this.advance().lexeme as "READ" | "WRITE" | "APPEND";
    }
    throw this.error(this.peek(), message);
  }

  private matchKeyword(keyword: string): boolean {
    if (!this.checkKeyword(keyword)) return false;
    this.advance();
    return true;
  }

  private checkKeyword(keyword: string): boolean {
    return this.peek().type === "KEYWORD" && this.peek().lexeme === keyword;
  }

  private consume(type: Token["type"], message: string): Token {
    if (this.check(type)) return this.advance();
    throw this.error(this.peek(), message);
  }

  private match(type: Token["type"]): boolean {
    if (!this.check(type)) return false;
    this.advance();
    return true;
  }

  private check(type: Token["type"]): boolean {
    if (this.isAtEnd()) return type === "EOF";
    return this.peek().type === type;
  }

  private skipNewlines(): void {
    while (this.match("NEWLINE")) {
      // consume line breaks
    }
  }

  private advance(): Token {
    if (!this.isAtEnd()) this.current += 1;
    return this.previous();
  }

  private isAtEnd(): boolean {
    return this.peek().type === "EOF";
  }

  private peek(): Token {
    return this.tokens[this.current];
  }

  private previous(): Token {
    return this.tokens[this.current - 1];
  }

  private error(token: Token, message: string): ParseError {
    return new ParseError(message, token.line, token.column);
  }
}

export const parse = (tokens: Token[]): ProgramNode => {
  const parser = new Parser(tokens);
  return parser.parseProgram();
};
