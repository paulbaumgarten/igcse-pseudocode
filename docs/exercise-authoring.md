# Exercise authoring

Place files in `public/exercises/`.

- `index.json` lists all exercises.
- Each exercise file defines prompt, starterCode, tests.

Minimal exercise schema:

```json
{
  "id": "ex-id",
  "title": "Title",
  "prompt": "Task",
  "starterCode": "DECLARE ...",
  "tests": [
    {
      "id": "t1",
      "name": "Test name",
      "visible": true,
      "input": ["5"],
      "expectOutputLines": ["15"],
      "expectVars": [{ "name": "Total", "expected": 15 }]
    }
  ]
}
```
