package com.acn.callmonitor

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.database.Cursor
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.CallLog
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class CallLogObserver(
    private val context: Context,
    handler: Handler = Handler(Looper.getMainLooper())
) : ContentObserver(handler) {

    private val scope = CoroutineScope(Dispatchers.IO)
    private val reconciler = CallLogReconciler(context)
    private val prefs = PreferencesManager.getInstance(context)

    companion object {
        @Volatile
        private var isRegistered = false

        fun startObserving(context: Context): CallLogObserver? {
            if (isRegistered) return null
            val hasPerm = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.READ_CALL_LOG
            ) == PackageManager.PERMISSION_GRANTED

            if (!hasPerm) return null

            return try {
                val observer = CallLogObserver(context.applicationContext)
                context.contentResolver.registerContentObserver(
                    CallLog.Calls.CONTENT_URI,
                    true,
                    observer
                )
                isRegistered = true
                observer
            } catch (e: Exception) {
                null
            }
        }
    }

    override fun onChange(selfChange: Boolean, uri: Uri?) {
        super.onChange(selfChange, uri)
        if (!prefs.isMonitoringEnabled) return

        scope.launch {
            try {
                // Synthetic catch-all check on latest CallLog entries
                val dummySession = CallSession(
                    startedAt = System.currentTimeMillis() - 5_000L,
                    endedAt = System.currentTimeMillis()
                )
                reconciler.reconcileCallSession(dummySession, initialDelayMs = 200L)
            } catch (e: Exception) {
                // Ignore observer query errors
            }
        }
    }
}
