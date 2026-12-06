# Sensor API

1. In Vercel add an environment variable `SENSOR_API_KEY` (a long random string) and redeploy.
2. In the app, open **Admin → Bins & QR codes** and add each bin. Note its id (e.g. `SB-001`).
3. Each sensor sends a reading whenever the level changes (and every few minutes as a heartbeat):

```bash
curl -X POST https://YOUR-SITE.vercel.app/api/sensor/readings \
  -H "x-api-key: YOUR_SENSOR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"binId":"SB-001","fill":63,"battery":87,"deposit":true}'
```

| Field | Meaning |
|---|---|
| `binId` | the bin's id (required) |
| `fill` | fill level in percent, 0-100 (required) |
| `battery` | battery in percent (optional) |
| `deposit` | `true` when waste was just dropped in (optional) |

Set `REQUIRE_RECENT_DEPOSIT=1` to only give points for a QR scan within 10 minutes after a `deposit: true` reading.
