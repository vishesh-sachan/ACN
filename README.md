# ACN (After Call Notify)

<div align="center">
  <img src="./assets/images/icon.png" width="128" height="128" alt="ACN Logo" style="border-radius: 28px;" />
  <br />
  <h3>High-Reliability Real-Time Android Cellular Call Telemetry & Webhook Gateway</h3>
  <p>
    An enterprise-grade, open-source Android background telemetry service that intercepts cellular calls in real-time, reconciles exact durations and caller metadata, buffers offline events in SQLite, and streams enriched JSON payloads to any HTTPS webhook destination.
  </p>

  <p>
    <a href="#why-acn">Why ACN?</a> •
    <a href="#screenshots">Screenshots</a> •
    <a href="#features">Features</a> •
    <a href="#architecture">Architecture</a> •
    <a href="#webhook-protocol">Webhook Protocol</a> •
    <a href="#payload-schema">Payload Schema</a> •
    <a href="#server-examples">Server Examples</a> •
    <a href="#quick-start">Quick Start</a> •
    <a href="#codebase-structure">Codebase Structure</a> •
    <a href="#privacy--security">Privacy & Security</a>
  </p>
</div>

---

## Why ACN?

Most businesses and developers do not need a bulky, expensive IVR system or a complex cloud PBX setup just to automate follow-up workflows. Many telephony providers charge heavy recurring fees for "after-call notification" add-ons that do one simple thing: tell your server that a call just occurred on a phone.

We asked a simple question: **Why pay for a full IVR system when all you need is a reliable webhook trigger whenever a call hits your phone?**

**ACN (After Call Notify)** eliminates the middleman. It turns any standard Android device into a reliable, real-time webhook trigger. The second a call concludes—whether it was answered, missed, or rejected—ACN immediately captures the event and streams rich call metadata to your backend, CRM, or automation platforms (WhatsApp follow-ups, automated SMS, Zapier, Make, n8n).

* Zero virtual numbers or SIP trunks needed.
* Zero cloud PBX lock-in.
* Zero monthly IVR subscription bills.
* Works directly with your physical SIM cards.

---

## Screenshots

<div align="center">
  <table>
    <tr>
      <td align="center" width="33%">
        <img src="./assets/screenshots/home.png" alt="Live Telemetry Dashboard" width="100%" />
        <br />
        <sub><b>Live Telemetry Feed</b></sub>
      </td>
      <td align="center" width="33%">
        <img src="./assets/screenshots/webhook-setup.png" alt="Webhook Handshake Verification" width="100%" />
        <br />
        <sub><b>Webhook Verification</b></sub>
      </td>
      <td align="center" width="33%">
        <img src="./assets/screenshots/webhook-doc.png" alt="Developer Guide & In-App Documentation" width="100%" />
        <br />
        <sub><b>Developer Guide & Code</b></sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="33%">
        <img src="./assets/screenshots/settings.png" alt="Hardware & SIM Preferences" width="100%" />
        <br />
        <sub><b>SIM & Hardware Controls</b></sub>
      </td>
      <td align="center" width="33%">
        <img src="./assets/screenshots/permissions-wizard.png" alt="Guided Setup Wizard" width="100%" />
        <br />
        <sub><b>Guided Setup Wizard</b></sub>
      </td>
      <td align="center" width="33%"></td>
    </tr>
  </table>
</div>

---

## Features

* **Instant Call Interception**: Detects incoming, answered, missed, rejected, and outgoing calls via native Android telephony broadcasts (`TelephonyManager` and `CallLog` reconciliation).
* **Dual SIM Intelligence**: Accurately resolves active SIM slots (`0` for SIM 1, `1` for SIM 2), device SIM phone number (`monitoredPhoneNumber`), carrier network name, and display labels.
* **Zero-Loss Offline SQLite Buffer**: Every call event is persisted locally before dispatch. If network connectivity drops, events buffer safely and auto-sync via `WorkManager` when connectivity restores.
* **Challenge Handshake Verification**: Verifies webhook endpoints before activation using a cryptographic challenge code handshake with HTTP 200 validation.
* **Privacy-First Architecture**: Zero audio recording, zero contact scraping. Only call metadata is processed.
* **Pause-to-Discard Telemetry**: When paused, calls are discarded immediately in memory with zero disk logging or queue leakage.
* **Dynamic Island / Live Activity UI**: Built with React Native and Expo SDK 57, featuring a Dark Titanium palette, live pulse telemetry indicators, and interactive event inspector.
* **Integrated Developer Documentation**: Dedicated in-app guide (`/webhook`) with copy-pasteable server implementations for Express, Next.js, FastAPI, Flask, and Laravel.

---

## Architecture

```mermaid
flowchart TD
    subgraph Android OS Telephony
        A[Inbound / Outbound Call] --> B[CallStateReceiver]
        B --> C[CallStateManager]
        C --> D[CallLogReconciler]
    end

    subgraph Native Kotlin Core
        D --> E{Monitoring Active?}
        E -- No (Paused) --> F[Discard in Memory]
        E -- Yes --> G[SimInfoHelper: Resolve SIM 0/1 & Number]
        G --> H[(CallEvent SQLite DB)]
        H --> I[WebhookSyncManager]
    end

    subgraph Dispatch Engine
        I --> J{Internet Available?}
        J -- Yes --> K[HTTP POST Event Payload]
        J -- No --> L[WorkManager Exponential Backoff Queue]
        L --> I
        K --> M[Customer Webhook Endpoint]
    end

    subgraph React Native UI Bridge
        H <--> N[ACNCallMonitorModule Expo Bridge]
        N <--> O[Dynamic Island Live Activity Dashboard]
    end
```

---

## Webhook Protocol

ACN uses a two-phase webhook lifecycle:

### Phase 1: Verification Handshake (HTTP GET)
When configuring a webhook in ACN, the app sends a verification GET request:

```http
GET /webhook/calls?acn_mode=subscribe&acn_challenge=acn_challenge_9f4e2a1b&acn_verify_token=YOUR_SECRET_TOKEN HTTP/1.1
Host: api.yourdomain.com
User-Agent: ACN-Webhook-Verifier/1.0
X-ACN-Challenge: acn_challenge_9f4e2a1b
Authorization: Bearer YOUR_SECRET_TOKEN
```

**Server Requirement**:
* Validate `acn_verify_token` against your secret.
* Respond with **HTTP 200** and output the plain `acn_challenge` string in the response body.

---

### Phase 2: Real-Time Call Event Dispatch (HTTP POST)
Whenever a call finishes on a monitored SIM, ACN posts a JSON payload:

```http
POST /webhook/calls HTTP/1.1
Host: api.yourdomain.com
Content-Type: application/json; charset=utf-8
User-Agent: ACN-Android/1.0
X-ACN-Event-ID: 18f4a7c8-e320-41da-a750-f8ec0034a781
Authorization: Bearer YOUR_SECRET_TOKEN
```

---

## Payload Schema

### Complete 11-Field JSON Payload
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

### Field Reference Table

| Field | Type | Description |
| :--- | :--- | :--- |
| `eventId` | `string` (UUID) | Unique identifier for deduplication and idempotency |
| `eventType` | `string` | `incoming_answered` \| `incoming_missed` \| `incoming_rejected` \| `outgoing_answered` \| `outgoing_cancelled` |
| `direction` | `string` | `"inbound"` \| `"outbound"` |
| `remotePhoneNumber` | `string` | Normalized E.164 customer/client phone number |
| `phoneNumber` | `string` | Backward-compatible alias for `remotePhoneNumber` |
| `monitoredPhoneNumber` | `string \| null` | Device SIM number that handled or initiated the call |
| `simSlot` | `integer` | `0` for SIM 1, `1` for SIM 2 |
| `simCarrier` | `string \| null` | Mobile network carrier name (e.g., Airtel, Jio, Verizon) |
| `simDisplayName` | `string` | SIM slot label (e.g., `"SIM 1"`, `"SIM 2"`) |
| `timestamp` | `string` (ISO-8601) | UTC timestamp of call initiation |
| `durationSeconds` | `integer` | Call duration in seconds (`0` for missed/cancelled) |
| `source` | `string` | Origin platform (`"android"`) |

---

## Server Examples

<details>
<summary><b>Node.js (Express)</b></summary>

```javascript
const express = require('express');
const app = express();
app.use(express.json());

const VERIFY_TOKEN = process.env.ACN_VERIFY_TOKEN || 'your_secret_verify_token';

// 1. Handshake Verification (GET)
app.get('/webhook/calls', (req, res) => {
  const { acn_mode, acn_challenge, acn_verify_token } = req.query;

  if (acn_mode === 'subscribe' && acn_verify_token === VERIFY_TOKEN) {
    console.log('ACN Webhook Verified Successfully');
    return res.status(200).send(acn_challenge);
  }
  return res.status(403).send('Forbidden');
});

// 2. Real-Time Call Events (POST)
app.post('/webhook/calls', (req, res) => {
  const event = req.body;
  console.log(`[${event.eventType}] ${event.monitoredPhoneNumber} <- ${event.remotePhoneNumber} (${event.durationSeconds}s)`);
  
  // Return HTTP 200 promptly
  res.status(200).json({ received: true });
});

app.listen(3000, () => console.log('Webhook server running on port 3000'));
```
</details>

<details>
<summary><b>Next.js (App Router: route.ts)</b></summary>

```typescript
import { NextRequest, NextResponse } from 'next/server';

const VERIFY_TOKEN = process.env.ACN_VERIFY_TOKEN || 'your_secret_verify_token';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('acn_mode');
  const verifyToken = searchParams.get('acn_verify_token');
  const challenge = searchParams.get('acn_challenge');

  if (mode === 'subscribe' && verifyToken === VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse('Forbidden', { status: 403 });
}

export async function POST(req: NextRequest) {
  const event = await req.json();
  console.log('ACN Call Event:', event);
  return NextResponse.json({ success: true });
}
```
</details>

<details>
<summary><b>Python (FastAPI)</b></summary>

```python
from fastapi import FastAPI, Query, HTTPException, Response, Request

app = FastAPI()
VERIFY_TOKEN = "your_secret_verify_token"

@app.get("/webhook/calls")
def verify_webhook(
    acn_mode: str = Query(None),
    acn_verify_token: str = Query(None),
    acn_challenge: str = Query(None)
):
    if acn_mode == "subscribe" and acn_verify_token == VERIFY_TOKEN and acn_challenge:
        return Response(content=acn_challenge, media_type="text/plain")
    raise HTTPException(status_code=403, detail="Forbidden")

@app.post("/webhook/calls")
async def receive_call(request: Request):
    event = await request.json()
    print(f"Call {event.get('eventType')} on SIM {event.get('simSlot')} ({event.get('durationSeconds')}s)")
    return {"status": "ok"}
```
</details>

<details>
<summary><b>PHP (Laravel)</b></summary>

```php
<?php
// routes/api.php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

$VERIFY_TOKEN = env('ACN_VERIFY_TOKEN', 'your_secret_verify_token');

Route::get('/webhook/calls', function (Request $request) use ($VERIFY_TOKEN) {
    if ($request->query('acn_mode') === 'subscribe' && $request->query('acn_verify_token') === $VERIFY_TOKEN) {
        return response($request->query('acn_challenge'), 200)->header('Content-Type', 'text/plain');
    }
    return response('Forbidden', 403);
});

Route::post('/webhook/calls', function (Request $request) {
    $event = $request->json()->all();
    \Log::info('ACN Call Event: ', $event);
    return response()->json(['success' => true]);
});
```
</details>

---

## Quick Start

### Prerequisites
* **Node.js**: v18.0.0 or higher
* **Java Development Kit (JDK)**: JDK 17
* **Android SDK**: Build tools 34+ / Target SDK 36
* **Physical Android Device** (Dual SIM supported, Android 7.0+ / API 24+)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/vishesh-sachan/ACN.git
cd acn
npm install
```

### 2. Run Type Check
```bash
npx tsc --noEmit
```

### 3. Build & Launch on Android Device
```bash
# Start Metro bundler and compile native development client
npx expo run:android
```

### 4. Build Standalone Release APK
```bash
# Build locally
npx expo run:android --variant release

# Or build via EAS Cloud
eas build --platform android --profile production
```

---

## Codebase Structure

```
acn/
├── modules/
│   └── acn-call-monitor/          # Native Kotlin Android Module
│       ├── android/
│       │   └── src/main/java/com/acn/callmonitor/
│       │       ├── ACNCallMonitorModule.kt      # Expo Module Bridge
│       │       ├── CallEvent.kt                 # Data Models & JSON Serialization
│       │       ├── CallEventDatabase.kt         # Local SQLite Persistence
│       │       ├── CallLogReconciler.kt         # Duration & State Reconciliation
│       │       ├── CallStateManager.kt          # Telephony Broadcast Listener
│       │       ├── SimInfoHelper.kt             # Dual-SIM & Phone Number Resolver
│       │       ├── WebhookSyncManager.kt        # OkHttp Dispatch & Handshake Verifier
│       │       └── WebhookSyncWorker.kt         # Android WorkManager Offline Job
│       └── src/
│           ├── index.ts                         # TypeScript Module API
│           └── types.ts                         # Type Definitions
├── src/
│   ├── app/                                     # Expo Router Screens
│   │   ├── _layout.tsx                          # Root Provider & Splash Coordinator
│   │   ├── index.tsx                            # Dynamic Island Home Telemetry Feed
│   │   ├── explore.tsx                          # System Preferences & Health Controls
│   │   └── webhook.tsx                          # Dedicated Webhook Config & Documentation
│   ├── components/                              # Reusable Apple/Titanium Components
│   │   ├── AllCallsModal.tsx                    # Full Call Feed with Search & Filters
│   │   ├── CallEventDetailModal.tsx             # Event Metadata & Payload Inspector
│   │   ├── CallEventItem.tsx                    # Individual Call Feed Row Card
│   │   ├── CallEventList.tsx                    # Grouped Feed Container
│   │   ├── ConfirmationModal.tsx                # Glassmorphic Confirmation Dialog
│   │   ├── MetricCards.tsx                      # Floating Dispatched / Delivery Stats
│   │   ├── SetupWizardModal.tsx                 # Interactive 4-Step Onboarding Flow
│   │   └── SystemReadinessHero.tsx              # Live Activity Telemetry Status Card
│   ├── context/
│   │   └── ThemeContext.tsx                     # Dark / Light / System Theme Engine
│   └── services/
│       ├── callMonitorService.ts                # TypeScript Service Layer
│       ├── errorSanitizer.ts                    # Production Exception Sanitizer
│       └── settingsStorage.ts                   # AsyncStorage Persistence
├── plugins/
│   └── withAcnAndroid.js                        # Config Plugin for Android Permissions
├── app.json                                     # Expo App Configuration & Splash Assets
└── eas.json                                     # EAS Build Profiles
```

---

## Privacy & Security

* **Zero Voice / Audio Recording**: ACN contains **no microphone permissions** (`RECORD_AUDIO` is explicitly stripped in the Android Manifest).
* **Zero Contact Scraping**: `READ_CONTACTS` and `WRITE_CONTACTS` are strictly prohibited.
* **Encrypted HTTPS Transport**: Webhook communication requires secure TLS/HTTPS.
* **Error Sanitization**: Low-level native network or internal function traces are sanitized to prevent accidental data leaks.

---

## License

This project is open-source software licensed under the [MIT License](LICENSE).
