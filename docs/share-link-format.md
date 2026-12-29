# Share link format

Share links are URL hash payloads:

`#share=<compressed-payload>`

Payload format:

```json
{
  "v": 1,
  "exerciseId": "optional",
  "title": "optional",
  "code": "..."
}
```

Notes:

- No backend is used.
- Very long code can produce long URLs and may fail in some apps/browsers.
