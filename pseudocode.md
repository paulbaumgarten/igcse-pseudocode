IGCSE Pseudocode has some strict formatting rules and behaves a bit differently than Python. The biggest changes to remember are:

1. **Variables must be explicitly declared** before you use them.
2. **Keywords are ALWAYS UPPERCASE** (e.g., `IF`, `REPEAT`, `OUTPUT`).
3. **Assignment uses an arrow `<-`**, while the equals sign `=` is only used to compare things.
4. **Arrays and Strings are 1-indexed**, meaning the first item is at position `1` (not `0` like in Python).

---

## 1. Comments
* **Python:** `# This is a comment`
* **IGCSE:** `// This is a comment`

## 2. Data Types and Variables
Unlike Python, where you can just make up a variable on the fly, IGCSE Pseudocode requires you to `DECLARE` a variable and tell the computer what *type* of data it will hold.

### The Basic Data Types:
* `INTEGER`: A whole number (e.g., `5`, `-3`)
* `REAL`: A decimal number (float in Python) (e.g., `4.7`, `-4.0`)
* `CHAR`: A single character in single quotes (e.g., `'a'`, `'@'`)
* `STRING`: Text in double quotes (e.g., `"Hello"`)
* `BOOLEAN`: `TRUE` or `FALSE` (Note: ALL CAPS, unlike Python's `True`/`False`)

### Declaring Variables & Constants
```text
// Python:
// score = 0
// PI = 3.14

// IGCSE:
DECLARE Score : INTEGER
DECLARE PlayerName : STRING
CONSTANT PI = 3.14
```

## 3. Assignment
To give a variable a value, use the left-pointing arrow `<-`.

```text
// Python: score = score + 1
// IGCSE:
Score <- Score + 1
```

## 4. Operators
Most operators are the same, but there are a few important differences, particularly for division, exponents, and equality.

| Operation | Python | IGCSE Pseudocode |
| :--- | :--- | :--- |
| **Addition / Subtraction** | `+`, `-` | `+`, `-` |
| **Multiplication** | `*` | `*` |
| **Standard Division** | `/` | `/` |
| **Integer Division** (floor) | `//` | `DIV(a, b)` |
| **Modulo** (Remainder) | `%` | `MOD(a, b)` |
| **Exponent** (Power) | `**` | `^` |
| **Equal to** | `==` | `=` |
| **Not Equal to** | `!=` | `<>` |
| **And / Or / Not** | `and`, `or`, `not` | `AND`, `OR`, `NOT` |

*Example:* `IF Answer < 0 OR Answer > 100 THEN ...`

## 5. Input and Output
* **Python:** `name = input("Enter name: ")` and `print("Hello", name)`
* **IGCSE:**
```text
OUTPUT "Enter name: "
INPUT Name
OUTPUT "Hello ", Name
```

## 6. String Handling
**CRITICAL DIFFERENCE:** IGCSE strings start at index `1`, not `0`. Furthermore, you use functions instead of object methods.

* `LENGTH(Identifier)`: Gets the length. (Python: `len(string)`)
* `LCASE(Identifier)` / `UCASE(Identifier)`: Lowercase/Uppercase. (Python: `string.lower()`)
* `SUBSTRING(Identifier, start, length)`: Extracts a part of a string.
  * *Python:* `string[0:5]`
  * *IGCSE:* `SUBSTRING("Happy Days", 1, 5)` returns `"Happy"`

## 7. Arrays (Lists)
Python uses dynamic lists that can grow and hold anything. IGCSE uses fixed-size arrays where all items must be of the same type.

### Declaring Arrays
You must declare the bounds (usually starting at 1).
```text
// Declaring a 1D array of 30 strings
DECLARE StudentNames : ARRAY [1:30] OF STRING

// Declaring a 2D array (Grid)
DECLARE TicTacToe : ARRAY [1:3, 1:3] OF CHAR
```

### Accessing Arrays
Uses standard square brackets.
```text
StudentNames[1] <- "Alice"
TicTacToe[2, 3] <- 'X'
```

## 8. Selection (If statements)
Python uses indentation to figure out where an `if` block ends. IGCSE uses `ENDIF`. Python's `elif` is handled via nested `IF`s or `CASE` statements.

```text
// Python
if score > 50:
    print("Pass")
else:
    print("Fail")

// IGCSE
IF Score > 50
  THEN
    OUTPUT "Pass"
  ELSE
    OUTPUT "Fail"
ENDIF
```

### CASE Statements (Match / Switch)
Great for checking a single variable against many values.
```text
CASE OF Move
  'W' : Position <- Position - 10
  'S' : Position <- Position + 10
  OTHERWISE OUTPUT "Invalid Move"
ENDCASE
```

## 9. Iteration (Loops)

### The FOR Loop (Count-Controlled)
**CRITICAL DIFFERENCE:** IGCSE `FOR` loops are **inclusive** of the end value. `1 TO 10` runs 10 times. Python's `range(1, 10)` runs 9 times.

```text
// Python: for i in range(1, 11):
FOR i <- 1 TO 10
  OUTPUT i
NEXT i

// With a step (Python: range(10, 0, -1))
FOR i <- 10 TO 1 STEP -1
  OUTPUT i
NEXT i
```

### The WHILE Loop (Pre-condition)
Behaves exactly like Python.
```text
WHILE Number > 9 DO
  Number <- Number - 9
ENDWHILE
```

### The REPEAT Loop (Post-condition)
Python does not have a built-in "Do-While" loop. The `REPEAT` loop runs the code *at least once* and checks the condition at the end. **It stops when the condition becomes TRUE.**

```text
REPEAT
  OUTPUT "Enter password:"
  INPUT Password
UNTIL Password = "Secret"
```

## 10. Functions and Procedures
Python uses `def` for everything. IGCSE separates them into two concepts:
* **PROCEDURE:** Runs some code but *does not* return a value.
* **FUNCTION:** Runs some code and *returns* a value.

### Procedure
You must use `CALL` to run a procedure.
```text
PROCEDURE Line(Size : INTEGER)
  DECLARE i : INTEGER
  FOR i <- 1 TO Size
    OUTPUT "-"
  NEXT i
ENDPROCEDURE

// Calling it:
CALL Line(10)
```

### Function
You specify what data type is being returned. You do *not* use `CALL` to run it; just use it in an expression.
```text
FUNCTION SumSquare(Num1 : INTEGER, Num2 : INTEGER) RETURNS INTEGER
  RETURN (Num1 * Num1) + (Num2 * Num2)
ENDFUNCTION

// Calling it:
Answer <- SumSquare(3, 4)
```

## 11. File Handling
Python uses `open()`, `read()`, `write()`, and `close()`. IGCSE uses explicit commands.

```text
// Writing to a file
OPENFILE "log.txt" FOR WRITE
WRITEFILE "log.txt", "System started"
CLOSEFILE "log.txt"

// Reading from a file
DECLARE LineOfText : STRING
OPENFILE "data.txt" FOR READ
READFILE "data.txt", LineOfText
CLOSEFILE "data.txt"
```
