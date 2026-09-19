package com.acn.callmonitor

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

class CallEventDbHelper(context: Context) : SQLiteOpenHelper(
    context.applicationContext,
    DATABASE_NAME,
    null,
    DATABASE_VERSION
) {
    companion object {
        const val DATABASE_NAME = "acn_call_events.db"
        const val DATABASE_VERSION = 2

        const val TABLE_CALL_EVENTS = "call_events"
        const val COLUMN_ID = "id"
        const val COLUMN_EVENT_ID = "event_id"
        const val COLUMN_EVENT_TYPE = "event_type"
        const val COLUMN_DIRECTION = "direction"
        const val COLUMN_PHONE_NUMBER = "phone_number"
        const val COLUMN_TIMESTAMP = "timestamp"
        const val COLUMN_DURATION_SECONDS = "duration_seconds"
        const val COLUMN_SIM_SLOT = "sim_slot"
        const val COLUMN_SOURCE = "source"
        const val COLUMN_CREATED_AT = "created_at"
        const val COLUMN_SYNC_STATUS = "sync_status"
        const val COLUMN_RETRY_COUNT = "retry_count"
        const val COLUMN_LAST_ATTEMPT_AT = "last_attempt_at"
        const val COLUMN_ERROR_MESSAGE = "error_message"
        const val COLUMN_PAYLOAD_JSON = "payload_json"
    }

    override fun onCreate(db: SQLiteDatabase) {
        val createTableSql = """
            CREATE TABLE $TABLE_CALL_EVENTS (
                $COLUMN_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                $COLUMN_EVENT_ID TEXT UNIQUE NOT NULL,
                $COLUMN_EVENT_TYPE TEXT NOT NULL,
                $COLUMN_DIRECTION TEXT NOT NULL,
                $COLUMN_PHONE_NUMBER TEXT NOT NULL,
                $COLUMN_TIMESTAMP TEXT NOT NULL,
                $COLUMN_DURATION_SECONDS INTEGER NOT NULL DEFAULT 0,
                $COLUMN_SIM_SLOT INTEGER NOT NULL DEFAULT 0,
                $COLUMN_SOURCE TEXT NOT NULL DEFAULT 'android',
                $COLUMN_CREATED_AT INTEGER NOT NULL,
                $COLUMN_SYNC_STATUS TEXT NOT NULL DEFAULT 'PENDING',
                $COLUMN_RETRY_COUNT INTEGER NOT NULL DEFAULT 0,
                $COLUMN_LAST_ATTEMPT_AT INTEGER,
                $COLUMN_ERROR_MESSAGE TEXT,
                $COLUMN_PAYLOAD_JSON TEXT NOT NULL
            );
        """.trimIndent()

        db.execSQL(createTableSql)
        db.execSQL("CREATE INDEX idx_call_events_event_id ON $TABLE_CALL_EVENTS ($COLUMN_EVENT_ID);")
        db.execSQL("CREATE INDEX idx_call_events_created_at ON $TABLE_CALL_EVENTS ($COLUMN_CREATED_AT DESC);")
        db.execSQL("CREATE INDEX idx_call_events_sync_status ON $TABLE_CALL_EVENTS ($COLUMN_SYNC_STATUS);")
        db.execSQL("CREATE INDEX idx_call_events_sim_slot ON $TABLE_CALL_EVENTS ($COLUMN_SIM_SLOT);")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) {
            try {
                db.execSQL("ALTER TABLE $TABLE_CALL_EVENTS ADD COLUMN $COLUMN_SIM_SLOT INTEGER NOT NULL DEFAULT 0")
                db.execSQL("CREATE INDEX IF NOT EXISTS idx_call_events_sim_slot ON $TABLE_CALL_EVENTS ($COLUMN_SIM_SLOT)")
            } catch (e: Exception) {
                // Non-fatal if column already exists
            }
        }
    }
}
