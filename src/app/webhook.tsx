import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallMonitorService } from '@/services/callMonitorService';
import { ErrorSanitizer } from '@/services/errorSanitizer';
import type { DiagnosticsData, WebhookTestResult } from 'acn-call-monitor';

type TabType = 'CONFIG' | 'DOCS';
type CodeLang = 'NODE' | 'NEXT' | 'FASTAPI' | 'FLASK' | 'PHP' | 'SCHEMA';

export default function WebhookScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, isDark } = useAppTheme();

  const [activeTab, setActiveTab] = useState<TabType>('CONFIG');
  const [selectedLang, setSelectedLang] = useState<CodeLang>('NODE');
  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isWebhookEnabled, setIsWebhookEnabled] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [verifyResult, setVerifyResult] = useState<WebhookTestResult | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const diag = await CallMonitorService.getDiagnostics();
      setDiagnostics(diag);
      setIsWebhookEnabled(diag.webhook.isWebhookEnabled !== false);
      if (diag.webhook.webhookUrl) {
        setUrl(diag.webhook.webhookUrl);
      }
      if (diag.webhook.authToken) {
        setToken(diag.webhook.authToken);
      }
    } catch (e) {
      console.warn('Error loading webhook config:', e);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isConfigured = Boolean(
    diagnostics?.webhook.webhookUrl && diagnostics.webhook.webhookUrl.startsWith('https://')
  );

  const isValidUrl = url.trim().toLowerCase().startsWith('https://');

  const handleVerifyAndSave = async () => {
    if (!isValidUrl) return;

    setIsVerifying(true);
    setVerifyResult(null);
    setTestResult(null);

    // Generate unique random challenge string
    const randomHex = Math.random().toString(36).substring(2, 10);
    const challengeCode = `acn_challenge_${randomHex}`;

    try {
      const res = await CallMonitorService.verifyWebhookHandshake(
        url.trim(),
        token.trim() || null,
        challengeCode
      );

      setVerifyResult(res);

      if (res.success) {
        await CallMonitorService.saveWebhookConfig(url.trim(), token.trim() || null);
        loadData();
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleToggleWebhookEnabled = async (value: boolean) => {
    setIsWebhookEnabled(value);
    await CallMonitorService.setWebhookEnabled(value);
    loadData();
  };

  const handleSendTestPing = async () => {
    setIsSendingTest(true);
    setTestResult(null);
    try {
      await CallMonitorService.sendTestEvent();
      setTestResult('✓ Sample call event dispatched to webhook');
    } catch (e: any) {
      setTestResult(`✗ ${ErrorSanitizer.sanitize(e)}`);
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleCopyCode = async () => {
    const snippet = codeSnippets[selectedLang]?.code;
    if (snippet) {
      await Clipboard.setStringAsync(snippet);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const codeSnippets: Record<CodeLang, { title: string; code: string }> = {
    NODE: {
      title: 'Node.js (Express)',
      code: `const express = require('express');
const app = express();
app.use(express.json());

const VERIFY_TOKEN = '${token || 'your_secret_verify_token'}';

// 1. Handshake Verification (GET)
app.get('/webhook/calls', (req, res) => {
  const mode = req.query.acn_mode;
  const verifyToken = req.query.acn_verify_token;
  const challenge = req.query.acn_challenge;

  if (mode === 'subscribe' && verifyToken === VERIFY_TOKEN) {
    console.log('✓ ACN Webhook Verified Successfully');
    return res.status(200).send(challenge);
  }
  return res.status(403).send('Forbidden: Token Mismatch');
});

// 2. Real-Time Call Events (POST)
app.post('/webhook/calls', (req, res) => {
  const event = req.body;
  console.log(\`[\${event.eventType}] \${event.monitoredPhoneNumber} <- \${event.remotePhoneNumber} (\${event.durationSeconds}s)\`);
  
  // Return HTTP 200 promptly
  res.status(200).json({ received: true });
});

app.listen(3000, () => console.log('Server running on port 3000'));`,
    },
    NEXT: {
      title: 'Next.js App Router (route.ts)',
      code: `// app/api/webhook/calls/route.ts
import { NextRequest, NextResponse } from 'next/server';

const VERIFY_TOKEN = process.env.ACN_VERIFY_TOKEN || '${token || 'your_secret_verify_token'}';

// 1. Handshake Verification (GET)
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

// 2. Process Incoming Call Event (POST)
export async function POST(req: NextRequest) {
  const event = await req.json();
  console.log('ACN Call Event:', event);

  return NextResponse.json({ success: true });
}`,
    },
    FASTAPI: {
      title: 'Python (FastAPI)',
      code: `from fastapi import FastAPI, Query, HTTPException, Response, Request

app = FastAPI()
VERIFY_TOKEN = "${token || 'your_secret_verify_token'}"

# 1. Handshake Verification (GET)
@app.get("/webhook/calls")
def verify_webhook(
    acn_mode: str = Query(None),
    acn_verify_token: str = Query(None),
    acn_challenge: str = Query(None)
):
    if acn_mode == "subscribe" and acn_verify_token == VERIFY_TOKEN and acn_challenge:
        return Response(content=acn_challenge, media_type="text/plain")
    raise HTTPException(status_code=403, detail="Forbidden")

# 2. Receive Call Event (POST)
@app.post("/webhook/calls")
async def handle_call_event(request: Request):
    event = await request.json()
    print(f"Call {event.get('eventType')} on {event.get('monitoredPhoneNumber')} from {event.get('remotePhoneNumber')}")
    return {"status": "ok"}`,
    },
    FLASK: {
      title: 'Python (Flask)',
      code: `from flask import Flask, request, jsonify

app = Flask(__name__)
VERIFY_TOKEN = "${token || 'your_secret_verify_token'}"

# 1. Handshake Verification (GET)
@app.route("/webhook/calls", methods=["GET"])
def verify():
    mode = request.args.get("acn_mode")
    verify_token = request.args.get("acn_verify_token")
    challenge = request.args.get("acn_challenge")

    if mode == "subscribe" and verify_token == VERIFY_TOKEN:
        return challenge, 200
    return "Forbidden", 403

# 2. Call Events (POST)
@app.route("/webhook/calls", methods=["POST"])
def receive_call():
    event = request.get_json()
    print(f"Received call event: {event}")
    return jsonify({"received": True}), 200

if __name__ == "__main__":
    app.run(port=5000)`,
    },
    PHP: {
      title: 'PHP (Laravel)',
      code: `<?php
// routes/api.php
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Route;

$VERIFY_TOKEN = env('ACN_VERIFY_TOKEN', '${token || 'your_secret_verify_token'}');

// 1. Handshake Verification (GET)
Route::get('/webhook/calls', function (Request $request) use ($VERIFY_TOKEN) {
    $mode = $request->query('acn_mode');
    $token = $request->query('acn_verify_token');
    $challenge = $request->query('acn_challenge');

    if ($mode === 'subscribe' && $token === $VERIFY_TOKEN) {
        return response($challenge, 200)->header('Content-Type', 'text/plain');
    }
    return response('Forbidden', 403);
});

// 2. Call Event Handler (POST)
Route::post('/webhook/calls', function (Request $request) {
    $event = $request->json()->all();
    \\Log::info('ACN Call Event: ', $event);
    return response()->json(['success' => true]);
});`,
    },
    SCHEMA: {
      title: 'JSON Payload Schema',
      code: `{
  "eventId": "3c91d8a4-56b1-4f1e-9a2c-1234567890ab",
  "eventType": "incoming_answered",
  "direction": "inbound",

  "remotePhoneNumber": "+919876543210",
  "monitoredPhoneNumber": "+919988776655",

  "simSlot": 0,
  "simCarrier": "Airtel",
  "simDisplayName": "SIM 1",

  "timestamp": "2026-08-28T09:45:00.000Z",
  "durationSeconds": 142,
  "source": "android"
}`,
    },
  };

  const languages: { key: CodeLang; label: string }[] = [
    { key: 'NODE', label: 'Node (Express)' },
    { key: 'NEXT', label: 'Next.js' },
    { key: 'FASTAPI', label: 'FastAPI' },
    { key: 'FLASK', label: 'Flask' },
    { key: 'PHP', label: 'Laravel' },
    { key: 'SCHEMA', label: 'Payload Schema' },
  ];

  return (
    <View style={[styles.canvas, { backgroundColor: theme.background, paddingTop: Math.max(insets.top, 12) }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.background}
      />

      {/* Top Navigation Bar */}
      <View style={[styles.navBar, { borderBottomColor: theme.border }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={[styles.backBtn, { backgroundColor: theme.surfaceSubdued }]}
          onPress={() => router.back()}>
          <Feather name="arrow-left" size={16} color={theme.textPrimary} />
        </TouchableOpacity>

        <View style={styles.navTitleGroup}>
          <Text style={[styles.navTitle, { color: theme.textPrimary }]}>
            Webhook Endpoint
          </Text>
          <Text style={[styles.navSubtitle, { color: theme.textMuted }]}>
            Real-Time Telemetry & Verification
          </Text>
        </View>
      </View>

      {/* Segmented Tab Switcher */}
      <View style={[styles.tabBar, { backgroundColor: theme.surface, borderBottomColor: theme.borderSubtle }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={[
            styles.tabBtn,
            activeTab === 'CONFIG' && [styles.tabBtnActive, { backgroundColor: theme.surfaceSubdued }],
          ]}
          onPress={() => setActiveTab('CONFIG')}>
          <Feather
            name="sliders"
            size={13}
            color={activeTab === 'CONFIG' ? theme.textPrimary : theme.textMuted}
          />
          <Text
            style={[
              styles.tabBtnText,
              { color: activeTab === 'CONFIG' ? theme.textPrimary : theme.textMuted },
            ]}>
            Configure
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          style={[
            styles.tabBtn,
            activeTab === 'DOCS' && [styles.tabBtnActive, { backgroundColor: theme.surfaceSubdued }],
          ]}
          onPress={() => setActiveTab('DOCS')}>
          <Feather
            name="book-open"
            size={13}
            color={activeTab === 'DOCS' ? theme.textPrimary : theme.textMuted}
          />
          <Text
            style={[
              styles.tabBtnText,
              { color: activeTab === 'DOCS' ? theme.textPrimary : theme.textMuted },
            ]}>
            Developer Guide
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.contentContainer}>
        {/* TAB 1: CONFIGURE */}
        {activeTab === 'CONFIG' && (
          <>
            {/* Status Capsule */}
            <View
              style={[
                styles.statusCapsuleCard,
                {
                  backgroundColor: isConfigured ? theme.mintBg : theme.surface,
                  borderColor: isConfigured ? theme.mintBorder : theme.border,
                },
              ]}>
              <View style={styles.statusCapsuleHeader}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: isConfigured ? theme.mint : theme.status.warning },
                  ]}
                />
                <Text
                  style={[
                    styles.statusCapsuleTitle,
                    { color: isConfigured ? theme.mint : theme.textPrimary },
                  ]}>
                  {isConfigured ? 'Endpoint Verified & Active' : 'Webhook Not Configured'}
                </Text>
              </View>
              <Text style={[styles.statusCapsuleDesc, { color: theme.textSecondary }]}>
                {isConfigured
                  ? `Events stream automatically to ${diagnostics?.webhook.webhookUrl}`
                  : 'Provide an HTTPS URL and verify handshake to begin streaming call events.'}
              </Text>
            </View>

            {/* Webhook Delivery Toggle Card */}
            {isConfigured && (
              <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginBottom: 12 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1, marginRight: 12 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary, marginBottom: 2 }}>
                      Webhook Dispatch
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textSecondary, lineHeight: 15 }}>
                      {isWebhookEnabled
                        ? 'Real-time HTTP delivery is active. Monitored calls are dispatched immediately.'
                        : 'Webhook delivery is paused. Calls are logged locally in SQLite without sending HTTP requests.'}
                    </Text>
                  </View>
                  <Switch
                    value={isWebhookEnabled}
                    onValueChange={handleToggleWebhookEnabled}
                    trackColor={{ false: theme.surfaceSubdued, true: theme.mintBg }}
                    thumbColor={isWebhookEnabled ? theme.mint : theme.textMuted}
                  />
                </View>
              </View>
            )}

            {/* Input Form */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                HTTPS ENDPOINT URL
              </Text>
              <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceSubdued }]}>
                <TextInput
                  style={[styles.input, { color: theme.textPrimary }]}
                  placeholder="https://api.yourdomain.com/webhook/calls"
                  placeholderTextColor={theme.textMuted}
                  value={url}
                  onChangeText={setUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
                {isValidUrl && <Feather name="check" size={14} color={theme.mint} />}
              </View>

              <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                VERIFY TOKEN / SECRET (OPTIONAL)
              </Text>
              <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceSubdued }]}>
                <TextInput
                  style={[styles.input, { color: theme.textPrimary }]}
                  placeholder="Secret bearer verification token"
                  placeholderTextColor={theme.textMuted}
                  value={token}
                  onChangeText={setToken}
                  secureTextEntry={!showToken}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity onPress={() => setShowToken(!showToken)}>
                  <Feather
                    name={showToken ? 'eye-off' : 'eye'}
                    size={14}
                    color={theme.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              {/* Handshake Info Note */}
              <View style={[styles.handshakeInfo, { backgroundColor: theme.surfaceSubdued }]}>
                <Feather name="shield" size={13} color={theme.textSecondary} />
                <Text style={[styles.handshakeInfoText, { color: theme.textSecondary }]}>
                  ACN will send a GET request with a challenge code. Your server must return the challenge code with HTTP 200.
                </Text>
              </View>

              {/* Action Button: "Verify and Save" */}
              <TouchableOpacity
                activeOpacity={0.7}
                style={[
                  styles.primaryBtn,
                  { backgroundColor: theme.primary },
                  (!isValidUrl || isVerifying) && styles.btnDisabled,
                ]}
                onPress={handleVerifyAndSave}
                disabled={!isValidUrl || isVerifying}>
                {isVerifying ? (
                  <ActivityIndicator size="small" color={theme.primaryForeground} />
                ) : (
                  <>
                    <Feather name="check-circle" size={14} color={theme.primaryForeground} />
                    <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
                      Verify and Save
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Result Feedback */}
              {verifyResult && (
                <View
                  style={[
                    styles.feedbackBox,
                    {
                      backgroundColor: verifyResult.success
                        ? theme.mintBg
                        : theme.status.dangerBg,
                      borderColor: verifyResult.success
                        ? theme.mintBorder
                        : theme.status.dangerBorder,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.feedbackTitle,
                      {
                        color: verifyResult.success
                          ? theme.mint
                          : theme.status.danger,
                      },
                    ]}>
                    {verifyResult.success
                      ? '✓ Verified Successfully'
                      : '✗ Verification Failed'}
                  </Text>
                  <Text style={[styles.feedbackMsg, { color: theme.textPrimary }]}>
                    {verifyResult.message}
                  </Text>
                </View>
              )}
            </View>

            {/* Diagnostic Dispatch Tool */}
            {isConfigured && (
              <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>
                  LIVE DISPATCH TEST
                </Text>
                <Text style={[styles.infoExplanation, { color: theme.textSecondary }]}>
                  Send a sample call event JSON payload via HTTP POST to test your server's live ingestion pipeline.
                </Text>

                <TouchableOpacity
                  activeOpacity={0.7}
                  style={[styles.outlineBtn, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}
                  onPress={handleSendTestPing}
                  disabled={isSendingTest}>
                  {isSendingTest ? (
                    <ActivityIndicator size="small" color={theme.textPrimary} />
                  ) : (
                    <>
                      <Feather name="send" size={13} color={theme.textPrimary} />
                      <Text style={[styles.outlineBtnText, { color: theme.textPrimary }]}>
                        Send Sample Call Event
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {testResult && (
                  <Text style={[styles.testResultMsg, { color: theme.mint }]}>
                    {testResult}
                  </Text>
                )}
              </View>
            )}
          </>
        )}

        {/* TAB 2: DEVELOPER GUIDE */}
        {activeTab === 'DOCS' && (
          <View style={styles.docsContainer}>
            {/* Step 1: GET Verification Handshake */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.stepHeaderRow}>
                <View style={[styles.stepNumberBadge, { backgroundColor: theme.surfaceSubdued }]}>
                  <Text style={[styles.stepNumberText, { color: theme.textPrimary }]}>1</Text>
                </View>
                <Text style={[styles.docHeading, { color: theme.textPrimary }]}>
                  Verification Handshake (HTTP GET)
                </Text>
              </View>

              <Text style={[styles.docBody, { color: theme.textSecondary }]}>
                When you click <Text style={{ fontWeight: '700' }}>"Verify and Save"</Text>, ACN sends an HTTP GET request to your endpoint with the following query parameters:
              </Text>

              <View style={[styles.paramsTable, { backgroundColor: theme.surfaceSubdued }]}>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>acn_mode</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Always set to "subscribe"</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>acn_challenge</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Random string generated by ACN</Text>
                </View>
                <View style={[styles.paramRow, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>acn_verify_token</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Your optional secret verify token</Text>
                </View>
              </View>

              <Text style={[styles.docBody, { color: theme.textSecondary, marginTop: 10 }]}>
                👉 <Text style={{ fontWeight: '700' }}>Action Required:</Text> If the verify token matches, respond with <Text style={styles.monoInline}>HTTP 200</Text> and print the plain <Text style={styles.monoInline}>acn_challenge</Text> string in the response body.
              </Text>
            </View>

            {/* Step 2: POST Live Call Events */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.stepHeaderRow}>
                <View style={[styles.stepNumberBadge, { backgroundColor: theme.surfaceSubdued }]}>
                  <Text style={[styles.stepNumberText, { color: theme.textPrimary }]}>2</Text>
                </View>
                <Text style={[styles.docHeading, { color: theme.textPrimary }]}>
                  Live Call Ingestion (HTTP POST)
                </Text>
              </View>

              <Text style={[styles.docBody, { color: theme.textSecondary }]}>
                Whenever a call concludes on a monitored SIM, ACN sends an HTTP POST request with a JSON payload:
              </Text>

              <View style={[styles.paramsTable, { backgroundColor: theme.surfaceSubdued }]}>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>eventId</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Unique UUID for event deduplication</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>eventType</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>incoming_answered, incoming_missed, outgoing_answered...</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>direction</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>"inbound" | "outbound"</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>remotePhoneNumber</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Customer / client phone number</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>monitoredPhoneNumber</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Your device SIM phone number</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>simSlot</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>0 for SIM 1, 1 for SIM 2</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>simCarrier</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Carrier network name (e.g. Airtel, Jio)</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>simDisplayName</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>SIM display label (e.g. "SIM 1", "SIM 2")</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>timestamp</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>UTC ISO-8601 call start timestamp</Text>
                </View>
                <View style={styles.paramRow}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>durationSeconds</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Exact call duration (0 if missed)</Text>
                </View>
                <View style={[styles.paramRow, { borderBottomWidth: 0 }]}>
                  <Text style={[styles.paramName, { color: theme.textPrimary }]}>source</Text>
                  <Text style={[styles.paramDesc, { color: theme.textMuted }]}>Origin platform ("android")</Text>
                </View>
              </View>
            </View>

            {/* Language Selector */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.langScroll}>
              {languages.map((lang) => {
                const isSelected = selectedLang === lang.key;
                return (
                  <TouchableOpacity
                    key={lang.key}
                    style={[
                      styles.langChip,
                      {
                        backgroundColor: isSelected ? theme.surfaceActive : theme.surface,
                        borderColor: isSelected ? theme.borderHighlight : theme.border,
                      },
                    ]}
                    onPress={() => setSelectedLang(lang.key)}>
                    <Text
                      style={[
                        styles.langChipText,
                        { color: isSelected ? theme.textPrimary : theme.textMuted },
                      ]}>
                      {lang.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Code Block with Readable Slate Styling */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.codeHeader}>
                <Text style={[styles.codeTitle, { color: theme.textMuted }]}>
                  {codeSnippets[selectedLang].title}
                </Text>
                <TouchableOpacity
                  style={[styles.copyBtn, { backgroundColor: theme.surfaceSubdued }]}
                  onPress={handleCopyCode}>
                  <Feather
                    name={copied ? 'check' : 'copy'}
                    size={12}
                    color={copied ? theme.mint : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.copyBtnText,
                      { color: copied ? theme.mint : theme.textSecondary },
                    ]}>
                    {copied ? 'Copied' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.codeBox, { backgroundColor: '#0B0D13', borderColor: 'rgba(255,255,255,0.08)' }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                  <Text style={styles.slateCodeText}>
                    {codeSnippets[selectedLang].code}
                  </Text>
                </ScrollView>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 48,
    paddingTop: 12,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleGroup: {
    flex: 1,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  navSubtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  tabBar: {
    flexDirection: 'row',
    padding: 6,
    borderBottomWidth: 1,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: BrandTheme.radius.md,
  },
  tabBtnActive: {
    elevation: 1,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusCapsuleCard: {
    padding: 14,
    borderRadius: BrandTheme.radius.lg,
    borderWidth: 1,
    marginBottom: 12,
  },
  statusCapsuleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: BrandTheme.radius.full,
  },
  statusCapsuleTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  statusCapsuleDesc: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  card: {
    borderRadius: BrandTheme.radius.lg,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardSectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
    marginTop: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  input: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 9,
  },
  handshakeInfo: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: BrandTheme.radius.md,
    marginBottom: 12,
  },
  handshakeInfoText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: BrandTheme.radius.full,
  },
  primaryBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
    marginTop: 8,
  },
  outlineBtnText: {
    fontWeight: '700',
    fontSize: 12,
  },
  feedbackBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  feedbackTitle: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 3,
  },
  feedbackMsg: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  infoExplanation: {
    fontSize: 11,
    lineHeight: 16,
  },
  testResultMsg: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  docsContainer: {
    gap: 12,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stepNumberBadge: {
    width: 22,
    height: 22,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 11,
    fontWeight: '800',
  },
  docHeading: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  docBody: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  paramsTable: {
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 8,
  },
  paramRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  paramName: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 0,
  },
  paramDesc: {
    fontSize: 10.5,
    flex: 1,
    textAlign: 'right',
  },
  monoInline: {
    fontFamily: BrandTheme.typography.monoFont,
    fontWeight: '700',
  },
  langScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  langChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  codeTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: BrandTheme.radius.xs,
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  codeBox: {
    borderRadius: BrandTheme.radius.md,
    padding: 12,
    borderWidth: 1,
  },
  slateCodeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11.5,
    lineHeight: 17,
    color: '#E2E8F0',
  },
});
