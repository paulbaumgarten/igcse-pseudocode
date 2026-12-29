# Language coverage (v1)

Implemented in v1:

- DECLARE / CONSTANT
- Scalar types: INTEGER, REAL, BOOLEAN, CHAR, STRING
- ARRAY declarations (1D/2D supported in parser/runtime)
- Assignment using <-
- INPUT / OUTPUT
- IF / THEN / ELSE / ENDIF
- CASE / OF / OTHERWISE / ENDCASE
- FOR / TO / STEP / NEXT
- WHILE / DO / ENDWHILE
- REPEAT / UNTIL
- PROCEDURE / CALL
- FUNCTION / RETURNS / RETURN
- Built-ins: DIV, MOD, LENGTH, LCASE, UCASE, SUBSTRING
- In-memory OPENFILE / READFILE / WRITEFILE / CLOSEFILE

Strict enforcement:

- Uppercase keywords only
- Declarations before use
- Structural block closing required
