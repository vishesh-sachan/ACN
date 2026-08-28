/**
 * Error Sanitizer Service
 * Translates low-level native exceptions and HTTP failures into user-friendly, security-safe messages.
 */

export class ErrorSanitizer {
  public static sanitize(error: any): string {
    if (!error) return 'An unexpected error occurred. Please try again.';

    const msg = typeof error === 'string' ? error : error.message || String(error);
    const lower = msg.toLowerCase();

    // 1. Host resolution / DNS failure
    if (lower.includes('unknownhostexception') || lower.includes('enotfound') || lower.includes('failed to connect to')) {
      return 'Could not resolve server host. Please check the domain name and ensure your server is connected to the internet.';
    }

    // 2. Connection refused
    if (lower.includes('connectexception') || lower.includes('econnrefused')) {
      return 'Connection refused by server. Ensure your backend application is running and reachable on HTTPS port 443.';
    }

    // 3. Connection Timeout
    if (lower.includes('sockettimeoutexception') || lower.includes('etimedout') || lower.includes('timeout')) {
      return 'Connection timed out (15s). Ensure your server responds promptly to incoming requests.';
    }

    // 4. SSL / TLS Certificate Issues
    if (lower.includes('sslhandshakeexception') || lower.includes('cert_has_expired') || lower.includes('ssl') || lower.includes('certificate')) {
      return 'SSL/TLS certificate verification failed. The webhook endpoint must have a valid, trusted HTTPS certificate.';
    }

    // 5. HTTP Status Codes
    if (lower.includes('404')) {
      return 'Endpoint not found (HTTP 404). Ensure your server handles GET requests on this exact route.';
    }
    if (lower.includes('401') || lower.includes('403')) {
      return 'Authentication rejected (HTTP 401/403). Please verify your secret verify token matches what the server expects.';
    }
    if (lower.includes('500') || lower.includes('502') || lower.includes('503') || lower.includes('504')) {
      return 'Internal server error (HTTP 5xx). Your server encountered an issue while processing the verification request.';
    }

    // 6. Challenge Mismatch
    if (lower.includes('challenge mismatch') || lower.includes('expected')) {
      return msg; // Already formatted cleanly
    }

    // 7. Non-HTTPS URL
    if (lower.includes('https://') || lower.includes('url must start')) {
      return 'Webhook destination must be a secure HTTPS endpoint (e.g. https://api.yourdomain.com/webhook).';
    }

    // 8. Bridge / Native rejection cleanup (remove "Call to function ... rejected")
    if (lower.includes('call to function') || lower.includes('has been rejected')) {
      const match = msg.match(/rejected:\s*(.+)$/i);
      if (match && match[1]) {
        return ErrorSanitizer.sanitize(match[1].trim());
      }
      return 'Unable to communicate with the native call monitoring service. Please verify app permissions.';
    }

    return msg.replace(/at\s+.+/g, '').trim();
  }
}
