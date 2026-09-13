package com.acn.callmonitor

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat

class CallStateReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        if (intent == null) return

        val stateManager = CallStateManager.getInstance(context)

        when (intent.action) {
            TelephonyManager.ACTION_PHONE_STATE_CHANGED -> {
                val state = intent.getStringExtra(TelephonyManager.EXTRA_STATE)
                @Suppress("DEPRECATION")
                val incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER)
                val slotId = detectSim(context, intent.extras)
                stateManager.onPhoneStateChanged(state, incomingNumber, slotId)
            }
            @Suppress("DEPRECATION")
            Intent.ACTION_NEW_OUTGOING_CALL -> {
                @Suppress("DEPRECATION")
                val outgoingNumber = intent.getStringExtra(Intent.EXTRA_PHONE_NUMBER)
                val slotId = detectSim(context, intent.extras)
                stateManager.onOutgoingCallInitiated(outgoingNumber, slotId)
            }
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            "android.intent.action.QUICKBOOT_POWERON",
            "com.htc.intent.action.QUICKBOOT_POWERON" -> {
                stateManager.onBoot()
            }
        }
    }

    private fun detectSim(context: Context, bundle: Bundle?): Int {
        if (bundle == null) return -1
        try {
            val subManager = context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
            val activeList = try {
                if (ContextCompat.checkSelfPermission(context, Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED) {
                    subManager?.activeSubscriptionInfoList
                } else null
            } catch (e: Exception) {
                null
            }

            // 1. Check for standard Android subscription ID extras
            val subIdKeys = arrayOf(
                "android.telephony.extra.SUBSCRIPTION_INDEX", // SubscriptionManager.EXTRA_SUBSCRIPTION_INDEX
                "subscription",
                "sub_id",
                "subscription_id"
            )

            for (key in subIdKeys) {
                if (bundle.containsKey(key)) {
                    val rawVal = bundle.get(key)
                    val subId = when (rawVal) {
                        is Int -> rawVal
                        is Long -> rawVal.toInt()
                        is String -> rawVal.toIntOrNull()
                        else -> null
                    }
                    if (subId != null && subId >= 0) {
                        // Resolve subscriptionId to physical slotIndex (0 or 1)
                        if (!activeList.isNullOrEmpty()) {
                            val match = activeList.find { it.subscriptionId == subId }
                            if (match != null) {
                                return match.simSlotIndex
                            }
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                            val slot = SubscriptionManager.getSlotIndex(subId)
                            if (slot in 0..1) return slot
                        }
                    }
                }
            }

            // 2. Check for slot / SIM index extras (Samsung, Xiaomi, MediaTek, Qualcomm, etc.)
            val slotKeys = arrayOf(
                "phone",
                "slot",
                "simId",
                "simSlot",
                "slot_id",
                "simnum",
                "slotId",
                "slotIdx",
                "android.telephony.extra.SLOT_INDEX",
                "sim_index",
                "com.android.phone.extra.slot"
            )

            for (key in slotKeys) {
                if (bundle.containsKey(key)) {
                    val rawVal = bundle.get(key)
                    val slot = when (rawVal) {
                        is Int -> rawVal
                        is Long -> rawVal.toInt()
                        is String -> rawVal.toIntOrNull()
                        else -> null
                    }
                    if (slot != null && slot >= 0) {
                        // Standard 0-indexed (0 for SIM 1, 1 for SIM 2)
                        if (slot in 0..1) {
                            return slot
                        }
                        // 1-indexed (1 for SIM 1, 2 for SIM 2) on certain MediaTek devices
                        if (slot in 1..2 && activeList?.any { it.simSlotIndex == slot } != true) {
                            return slot - 1
                        }
                    }
                }
            }
        } catch (e: Exception) {
            // Non-fatal exception in SIM detection
        }
        return -1
    }
}
