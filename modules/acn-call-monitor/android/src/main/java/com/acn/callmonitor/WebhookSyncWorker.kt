package com.acn.callmonitor

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters

class WebhookSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val syncManager = WebhookSyncManager.getInstance(applicationContext)
        val success = syncManager.processQueue()
        return if (success) {
            Result.success()
        } else {
            Result.retry()
        }
    }
}
