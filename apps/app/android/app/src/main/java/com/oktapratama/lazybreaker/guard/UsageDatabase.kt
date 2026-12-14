package com.oktapratama.lazybreaker.guard

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.Transaction

/** Pemakaian per hari produktif per aplikasi (sumber `app_usage_daily`). */
@Entity(tableName = "usage_daily", primaryKeys = ["day", "appId"])
data class UsageDailyEntity(
    val day: String,
    val appId: String,
    val seconds: Long,
    val launches: Int,
    val blocked: Int,
    val updatedAt: Long,
)

/** Kejadian Guard (sumber `guard_events`). `id` = UUID buatan native, jadi upsert aman. */
@Entity(tableName = "guard_event")
data class GuardEventEntity(
    @PrimaryKey val id: String,
    val kind: String,
    val appId: String?,
    val at: Long,
    val details: String,
)

data class AppTotal(val appId: String, val seconds: Long)

@Dao
interface UsageDao {
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertIgnore(row: UsageDailyEntity)

    @Query(
        "UPDATE usage_daily SET seconds = seconds + :seconds, launches = launches + :launches, " +
            "blocked = blocked + :blocked, updatedAt = :now WHERE day = :day AND appId = :appId",
    )
    suspend fun increment(day: String, appId: String, seconds: Long, launches: Int, blocked: Int, now: Long)

    /** Tambah ke baris (day, appId); dibuat dulu bila belum ada. */
    @Transaction
    suspend fun add(day: String, appId: String, seconds: Long, launches: Int, blocked: Int, now: Long) {
        insertIgnore(UsageDailyEntity(day, appId, 0, 0, 0, now))
        increment(day, appId, seconds, launches, blocked, now)
    }

    @Query("SELECT appId, seconds FROM usage_daily WHERE day = :day")
    suspend fun totals(day: String): List<AppTotal>

    @Query("SELECT * FROM usage_daily WHERE updatedAt > :sinceMs ORDER BY day, appId")
    suspend fun usageSince(sinceMs: Long): List<UsageDailyEntity>

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertEvent(event: GuardEventEntity)

    @Query("SELECT * FROM guard_event WHERE at > :sinceMs ORDER BY at")
    suspend fun eventsSince(sinceMs: Long): List<GuardEventEntity>

    @Query("SELECT COUNT(*) FROM guard_event WHERE kind = :kind AND at >= :fromMs")
    suspend fun countSince(kind: String, fromMs: Long): Int

    /** Data lebih dari 35 hari sudah tersinkron & tidak dibutuhkan native lagi. */
    @Query("DELETE FROM usage_daily WHERE day < :beforeDay")
    suspend fun pruneUsage(beforeDay: String)

    @Query("DELETE FROM guard_event WHERE at < :beforeMs")
    suspend fun pruneEvents(beforeMs: Long)
}

@Database(entities = [UsageDailyEntity::class, GuardEventEntity::class], version = 1, exportSchema = false)
abstract class UsageDatabase : RoomDatabase() {
    abstract fun usage(): UsageDao

    companion object {
        @Volatile private var instance: UsageDatabase? = null

        fun get(context: Context): UsageDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(context.applicationContext, UsageDatabase::class.java, "lazy_guard.db")
                .build().also { instance = it }
        }
    }
}
