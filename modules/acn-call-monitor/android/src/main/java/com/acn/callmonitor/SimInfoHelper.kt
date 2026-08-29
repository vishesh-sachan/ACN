package com.acn.callmonitor

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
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
        var matchedInfo: SubscriptionInfo? = null

        if (subManager != null && hasPhoneState) {
            try {
                val activeList = subManager.activeSubscriptionInfoList
                if (!activeList.isNullOrEmpty()) {
                    // 1. Try to match by phoneAccountId
                    if (!phoneAccountId.isNullOrBlank()) {
                        matchedInfo = activeList.find {
                            it.subscriptionId.toString() == phoneAccountId ||
                            it.iccId.equals(phoneAccountId, ignoreCase = true) ||
                            (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && it.cardId.toString() == phoneAccountId)
                        }
                    }

                    // 2. Try to match by hintSubId
                    if (matchedInfo == null && hintSubId >= 0) {
                        matchedInfo = activeList.find { it.subscriptionId == hintSubId }
                    }

                    // 3. Try to match by hintSlotId
                    if (matchedInfo == null && hintSlotId >= 0) {
                        matchedInfo = activeList.find { it.simSlotIndex == hintSlotId }
                    }

                    // 4. Default to first active SIM (SIM 1)
                    if (matchedInfo == null) {
                        matchedInfo = activeList.firstOrNull()
                    }
                }
            } catch (e: Exception) {
                // SubscriptionManager query failed
            }
        }

        val slotIndex = matchedInfo?.simSlotIndex ?: if (hintSlotId >= 0) hintSlotId else 0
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
                    val telephonyManager = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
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
