# Webhook Protocol & Payload Specification

This document defines the exact contract between **ACN (After Call Notify)** and your ingestion server.

---

## 1. Handshake Verification (HTTP GET)

Before activating a webhook destination, ACN performs an HTTP GET request to verify server ownership.

### Request Format
```http
GET /your-webhook-path?acn_mode=subscribe&acn_challenge=acn_challenge_7a8b9c&acn_verify_token=your_secret_token HTTP/1.1
Host: api.yourdomain.com
User-Agent: ACN-Webhook-Verifier/1.0
X-ACN-Challenge: acn_challenge_7a8b9c
Authorization: Bearer your_secret_token
```

### Server Response Requirement
* **HTTP Status**: `200 OK`
* **Response Body**: Plain text matching the exact `acn_challenge` query parameter (or JSON `{ "challenge": "acn_challenge_7a8b9c" }`).

---

## 2. Event Dispatch (HTTP POST)

Whenever a call is completed or missed, ACN sends an HTTP POST request.

### Request Format
```http
POST /your-webhook-path HTTP/1.1
Host: api.yourdomain.com
Content-Type: application/json; charset=utf-8
User-Agent: ACN-Android/1.0
X-ACN-Event-ID: 18f4a7c8-e320-41da-a750-f8ec0034a781
Authorization: Bearer your_secret_token
```

### Complete 11-Field JSON Schema
```json
{
  "eventId": "18f4a7c8-e320-41da-a750-f8ec0034a781",
  "eventType": "incoming_answered",
  "direction": "inbound",
  "remotePhoneNumber": "+919876543210",
  "phoneNumber": "+919876543210",
  "monitoredPhoneNumber": "+919988776655",
  "simSlot": 0,
  "simCarrier": "Airtel",
  "simDisplayName": "SIM 1",
  "timestamp": "2026-08-28T09:30:15.000Z",
  "durationSeconds": 134,
  "source": "android"
}
```

### Field Definitions

| Field | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `eventId` | `string` | Yes | UUID v4 for idempotency and event deduplication |
| `eventType` | `string` | Yes | `incoming_answered` \| `incoming_missed` \| `incoming_rejected` \| `outgoing_answered` \| `outgoing_cancelled` |
| `direction` | `string` | Yes | `"inbound"` \| `"outbound"` |
| `remotePhoneNumber` | `string` | Yes | Customer / client phone number |
| `phoneNumber` | `string` | Yes | Backward-compatible alias for `remotePhoneNumber` |
| `monitoredPhoneNumber` | `string \| null` | Yes | Device SIM number that handled the call |
| `simSlot` | `integer` | Yes | `0` for SIM 1, `1` for SIM 2 |
| `simCarrier` | `string \| null` | Yes | Carrier network name (e.g. Airtel, Jio, Verizon) |
| `simDisplayName` | `string` | Yes | Label for SIM (e.g. `"SIM 1"`, `"SIM 2"`) |
| `timestamp` | `string` | Yes | ISO-8601 UTC timestamp |
| `durationSeconds` | `integer` | Yes | Exact call duration in seconds (`0` if missed/cancelled) |
| `source` | `string` | Yes | Origin platform (`"android"`) |
