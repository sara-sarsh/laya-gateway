# Laya Decision Service API Contracts

Default Base URL: `http://127.0.0.1:8100`
Client Identification Header (recommended): `X-Client-Name: <project_name>` (sent automatically by `LayaClient` for multi-app traffic visualization in Laya Gateway)
Optional Auth Header (when `LAYA_API_KEY` is configured): `X-API-Key: <key>` or `Authorization: Bearer <key>`

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Public readiness, `loaded_models`, `default_model`, `project_lang`, `uptime_seconds` |
| `GET` | `/gateway/traffic` | Live multi-client stats and recent request/response previews (Gateway only) |
| `GET` | `/models` | Available checkpoints (`english`, `multilingual`, `typed-decisions`) and loaded state |
| `POST` | `/route` | Dry-run model selection without loading weights |
| `POST` | `/route/batch` | Dry-run routing for multiple requests |
| `POST` | `/predict` | Single-state typed evaluation (`str \| dict \| list` non-empty) |
| `POST` | `/predict/batch` | Multi-state heterogeneous batch evaluation |
| `POST` | `/decide` | JSON Schema / Pydantic-driven decision returning `values`, `confidence`, `probabilities` |

## Question Schemas

### 1. `noul` (Binary Yes/No)
```json
{
  "is_urgent": {
    "type": "noul",
    "instructions": "آیا این خبر اثر فوری بر قیمت سهم دارد؟",
    "criteria": {"true": "اثر کوتاه‌مدت و فوری", "false": "خبر عادی یا بلندمدت"}
  }
}
```
Response answer shape: `{"type": "noul", "noul": 0.88, "confidence": 0.88, "answer_confidence": 0.88}`

### 2. `choice` (Single-Select Classification)
```json
{
  "sentiment": {
    "type": "choice",
    "instructions": "جهت‌گیری خبر چیست؟",
    "criteria": {
      "bullish": "مثبت و رشدی",
      "bearish": "منفی و نزولی",
      "neutral": "خنثی"
    }
  }
}
```
Response answer shape: `{"type": "choice", "choice": "bullish", "probabilities": {...}, "confidence": 0.85, "answer_confidence": 0.85}`

### 3. `score` (Ordered Rubric, index 0 = lowest)
```json
{
  "impact_level": {
    "type": "score",
    "instructions": "شدت اثرگذاری خبر روی نماد چقدر است؟",
    "criteria": ["بی‌اثر", "اثر جزئی", "اثر متوسط", "اثر شدید و بنیادی"]
  }
}
```
Response answer shape: `{"type": "score", "score": 2.41, "legend": {...}, "probabilities": {...}, "confidence": 0.81, "answer_confidence": 0.81}`

## Error Status Codes
- `400`: Invalid model name, unsupported JSON Schema (`SchemaError`), or runtime `ValueError`
- `401`: Missing or invalid API key
- `422`: Invalid `state` (empty string/dict/list) or invalid `questions` schema
- `503`: Model weights unavailable or backend starting/unreachable
