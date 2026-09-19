package com.acn.callmonitor

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.telecom.TelecomManager
import android.telephony.SubscriptionInfo
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat

data class SimDetails(
    val slotIndex: Int,
    val subscriptionId: Int,
    val phoneNumber: String?,
    val carrierName: String?,
    val displayName: String?
)

object SimInfoHelper {

    /**
     * Returns the count of actively inserted SIM subscriptions.
     */
    fun getActiveSimCount(context: Context): Int {
        val hasPhoneState = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_PHONE_STATE
        ) == PackageManager.PERMISSION_GRANTED

        if (!hasPhoneState) return 1

        val subManager = context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
        return try {
            val list = subManager?.activeSubscriptionInfoList
            if (!list.isNullOrEmpty()) list.size else 1
        } catch (e: Exception) {
            1
        }
    }

    /**
     * Resolves SIM card details given a slotId, subscriptionId, or phoneAccount handle.
     */
    fun resolveSimDetails(
        context: Context,
        hintSlotId: Int = -1,
        hintSubId: Int = -1,
        phoneAccountId: String? = null
    ): SimDetails {
        val hasPhoneState = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.READ_PHONE_STATE
        ) == PackageManager.PERMISSION_GRANTED

        val hasPhoneNumbers = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.READ_PHONE_NUMBERS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            hasPhoneState
        }

        val subManager = context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
        val telecomManager = context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
        val telephonyManager = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager

        var matchedInfo: SubscriptionInfo? = null
        var activeList: List<SubscriptionInfo>? = null

        if (subManager != null && hasPhoneState) {
            try {
                activeList = subManager.activeSubscriptionInfoList
            } catch (e: Exception) {
                // SubscriptionManager query failed
            }
        }

        if (!activeList.isNullOrEmpty()) {
            // 1. Telecom PhoneAccountHandle matching
            if (!phoneAccountId.isNullOrBlank() && telecomManager != null && hasPhoneState) {
                try {
                    val phoneAccounts = telecomManager.callCapablePhoneAccounts
                    if (!phoneAccounts.isNullOrEmpty()) {
                        for (handle in phoneAccounts) {
                            val handleMatches = handle.id == phoneAccountId ||
                                    handle.id.equals(phoneAccountId, ignoreCase = true) ||
                                    phoneAccountId.contains(handle.id) ||
                                    handle.id.contains(phoneAccountId)
                            if (handleMatches) {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && telephonyManager != null) {
                                    try {
                                        val pinnedTelephony = telephonyManager.createForPhoneAccountHandle(handle)
                                        val subIdFromHandle = pinnedTelephony?.subscriptionId ?: -1
                                        if (subIdFromHandle >= 0) {
                                            matchedInfo = activeList.find { it.subscriptionId == subIdFromHandle }
                                            if (matchedInfo != null) break
                                        }
                                    } catch (e: Exception) {
                                        // Ignore
                                    }
                                }

                                try {
                                    val account = telecomManager.getPhoneAccount(handle)
                                    val subIdExtra = account?.extras?.getInt("android.telephony.extra.SUBSCRIPTION_INDEX", -1) ?: -1
                                    if (subIdExtra >= 0) {
                                        matchedInfo = activeList.find { it.subscriptionId == subIdExtra }
                                        if (matchedInfo != null) break
                                    }
                                    val label = account?.label?.toString()
                                    if (!label.isNullOrBlank()) {
                                        if (label.contains("2") || label.contains("SIM 2", ignoreCase = true)) {
                                            matchedInfo = activeList.find { it.simSlotIndex == 1 }
                                            if (matchedInfo != null) break
                                        } else if (label.contains("1") || label.contains("SIM 1", ignoreCase = true)) {
                                            matchedInfo = activeList.find { it.simSlotIndex == 0 }
                                            if (matchedInfo != null) break
                                        }
                                    }
                                } catch (e: Exception) {
                                    // Ignore
                                }
                            }
                        }
                    }
                } catch (e: Exception) {
                    // Telecom lookup failed
                }
            }

            // 2. Direct hintSubId match (e.g. from OEM CallLog column)
            if (matchedInfo == null && hintSubId >= 0) {
                matchedInfo = activeList.find { it.subscriptionId == hintSubId }
            }

            // 3. Hint slot match (from real-time broadcast extras or OEM slot column)
            if (matchedInfo == null && hintSlotId in 0..1) {
                matchedInfo = activeList.find { it.simSlotIndex == hintSlotId }
            }

            // 4. phoneAccountId matching (ICCID, cardId, slot index, subscriptionId)
            if (matchedInfo == null && !phoneAccountId.isNullOrBlank()) {
                // Check ICCID
                matchedInfo = activeList.find {
                    !it.iccId.isNullOrBlank() && it.iccId.equals(phoneAccountId, ignoreCase = true)
                }

                // Check cardId (Android 10+)
                if (matchedInfo == null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    matchedInfo = activeList.find { it.cardId.toString() == phoneAccountId }
                }

                // Check if phoneAccountId is an exact slot string ("0" for slot 0, "1" for slot 1, "2" for slot 1)
                if (matchedInfo == null && phoneAccountId == "0") {
                    matchedInfo = activeList.find { it.simSlotIndex == 0 }
                }

                if (matchedInfo == null && phoneAccountId == "2") {
                    matchedInfo = activeList.find { it.simSlotIndex == 1 } ?: activeList.find { it.subscriptionId == 2 }
                }

                // If phoneAccountId == "1", check if we can disambiguate between slot 1 and subId 1
                if (matchedInfo == null && phoneAccountId == "1") {
                    if (hintSlotId in 0..1) {
                        matchedInfo = activeList.find { it.simSlotIndex == hintSlotId }
                    } else {
                        // In dual-SIM phones where "0" is SIM 1 and "1" is SIM 2, map "1" to slot 1
                        matchedInfo = activeList.find { it.simSlotIndex == 1 } ?: activeList.find { it.subscriptionId == 1 }
                    }
                }

                // Check subscriptionId integer match
                if (matchedInfo == null) {
                    val parsedSubId = phoneAccountId.toIntOrNull()
                    if (parsedSubId != null && parsedSubId > 0) {
                        matchedInfo = activeList.find { it.subscriptionId == parsedSubId }
                    }
                }
            }

            // 5. Fallback if single active SIM inserted
            if (matchedInfo == null && activeList.size == 1) {
                matchedInfo = activeList.first()
            }
        }

        // Determine final slotIndex:
        // Prioritize matchedInfo, then valid hintSlotId (0 or 1), default to 0
        val slotIndex = matchedInfo?.simSlotIndex ?: if (hintSlotId in 0..1) hintSlotId else 0
        val subId = matchedInfo?.subscriptionId ?: if (hintSubId >= 0) hintSubId else -1
        val carrierName = matchedInfo?.carrierName?.toString()?.takeIf { it.isNotBlank() }
        val displayName = matchedInfo?.displayName?.toString()?.takeIf { it.isNotBlank() } ?: "SIM ${slotIndex + 1}"

        var simNumber: String? = null
        if (hasPhoneNumbers) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && subManager != null && subId >= 0) {
                    simNumber = subManager.getPhoneNumber(subId)
                }
                if (simNumber.isNullOrBlank() && matchedInfo != null) {
                    @Suppress("DEPRECATION")
                    simNumber = matchedInfo.number
                }
                if (simNumber.isNullOrBlank()) {
                    @Suppress("DEPRECATION")
                    simNumber = telephonyManager?.line1Number
                }
            } catch (e: Exception) {
                // Number retrieval protected or not available on carrier SIM
            }
        }

        val normalizedSimNumber = if (!simNumber.isNullOrBlank()) {
            PhoneNumberNormalizer.normalize(simNumber)
        } else null

        return SimDetails(
            slotIndex = slotIndex,
            subscriptionId = subId,
            phoneNumber = normalizedSimNumber,
            carrierName = carrierName,
            displayName = displayName
        )
    }
}
