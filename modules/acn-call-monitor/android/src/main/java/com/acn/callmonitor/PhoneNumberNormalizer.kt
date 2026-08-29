package com.acn.callmonitor

import java.util.regex.Pattern

/**
 * Robust phone number normalizer supporting Indian, International, and Private/Unknown callers.
 */
object PhoneNumberNormalizer {

    private val INDIAN_10_DIGIT_PATTERN = Pattern.compile("^[6-9]\\d{9}$")
    private val STRIP_NON_DIGIT_EXCEPT_PLUS = Pattern.compile("[^0-9+]")

    fun normalize(rawNumber: String?): String {
        if (rawNumber.isNullOrBlank()) {
            return "UNKNOWN"
        }

        val trimmed = rawNumber.trim()

        // Check for Android telecom withheld/private representation
        val upper = trimmed.uppercase()
        if (upper == "-1" || upper == "-2" || upper == "-3" ||
            upper == "UNKNOWN" || upper == "PRIVATE" || upper == "RESTRICTED" ||
            upper == "WITHHELD" || upper == "ANONYMOUS" || upper == "PAYPHONE" ||
            upper == "UNAVAILABLE"
        ) {
            return if (upper == "PRIVATE" || upper == "RESTRICTED" || upper == "-2") "PRIVATE" else "UNKNOWN"
        }

        // Clean formatting characters (spaces, dashes, parens, dots)
        var cleaned = STRIP_NON_DIGIT_EXCEPT_PLUS.matcher(trimmed).replaceAll("")

        if (cleaned.isEmpty()) {
            return "UNKNOWN"
        }

        // Convert international dial prefix 00 to +
        if (cleaned.startsWith("00")) {
            cleaned = "+" + cleaned.substring(2)
        }

        // If number starts with +, sanitize trailing digits
        if (cleaned.startsWith("+")) {
            val digitsOnly = cleaned.substring(1).replace("+", "")
            return if (digitsOnly.isNotEmpty()) "+$digitsOnly" else "UNKNOWN"
        }

        // Handle Indian phone numbers
        // Case 1: 10-digit number starting with 6,7,8,9
        if (cleaned.length == 10 && INDIAN_10_DIGIT_PATTERN.matcher(cleaned).matches()) {
            return "+91$cleaned"
        }

        // Case 2: 11-digit number starting with 0 followed by 10-digit Indian number
        if (cleaned.length == 11 && cleaned.startsWith("0")) {
            val potential10 = cleaned.substring(1)
            if (INDIAN_10_DIGIT_PATTERN.matcher(potential10).matches()) {
                return "+91$potential10"
            }
        }

        // Case 3: 12-digit number starting with 91 followed by 10-digit Indian number
        if (cleaned.length == 12 && cleaned.startsWith("91")) {
            val potential10 = cleaned.substring(2)
            if (INDIAN_10_DIGIT_PATTERN.matcher(potential10).matches()) {
                return "+91$potential10"
            }
            return "+$cleaned"
        }

        // Fallback for general numbers
        return if (cleaned.startsWith("+")) cleaned else "+$cleaned"
    }

    fun isUnknownOrPrivate(number: String): Boolean {
        val upper = number.uppercase()
        return upper == "UNKNOWN" || upper == "PRIVATE" || upper == "RESTRICTED"
    }

    fun areEqual(number1: String?, number2: String?): Boolean {
        if (number1.isNullOrBlank() || number2.isNullOrBlank()) {
            return false
        }
        val n1 = normalize(number1)
        val n2 = normalize(number2)
        if (n1 == n2) return true

        // Compare last 10 digits if numbers are long enough
        val digits1 = n1.filter { it.isDigit() }
        val digits2 = n2.filter { it.isDigit() }
        if (digits1.length >= 10 && digits2.length >= 10) {
            return digits1.takeLast(10) == digits2.takeLast(10)
        }
        return false
    }
}
