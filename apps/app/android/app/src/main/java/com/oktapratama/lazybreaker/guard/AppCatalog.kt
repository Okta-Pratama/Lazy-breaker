package com.oktapratama.lazybreaker.guard

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import androidx.core.net.toUri
import android.provider.Settings
import android.provider.Telephony
import android.telecom.TelecomManager
import android.util.Base64
import androidx.core.graphics.drawable.toBitmap
import java.io.ByteArrayOutputStream

/**
 * Daftar aplikasi yang bisa dipilih (`<queries>` LAUNCHER, tanpa QUERY_ALL_PACKAGES) dan
 * aplikasi yang wajib selalu boleh: telepon, SMS, peta, beranda, pengaturan (CLAUDE.md §9).
 */
object AppCatalog {
    data class InstalledApp(val id: String, val label: String, val category: String, val iconDataUrl: String?)

    fun installedApps(context: Context): List<InstalledApp> {
        val pm = context.packageManager
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val browsers = packagesFor(pm, Intent(Intent.ACTION_VIEW, "https://example.com".toUri()))
        val protected = protectedApps(context).toSet()
        return pm.queryIntentActivities(launcher, 0)
            .map { it.activityInfo.applicationInfo }
            .distinctBy { it.packageName }
            .filter { it.packageName != context.packageName && it.packageName !in protected }
            .map { info ->
                InstalledApp(
                    id = info.packageName,
                    label = pm.getApplicationLabel(info).toString(),
                    category = category(info, browsers),
                    iconDataUrl = icon(pm, info),
                )
            }
            .sortedBy { it.label.lowercase() }
    }

    fun protectedApps(context: Context): List<String> {
        val pm = context.packageManager
        val result = linkedSetOf(context.packageName)
        context.getSystemService(TelecomManager::class.java)?.defaultDialerPackage?.let(result::add)
        Telephony.Sms.getDefaultSmsPackage(context)?.let(result::add)
        result += packagesFor(pm, Intent(Intent.ACTION_DIAL))
        result += packagesFor(pm, Intent(Intent.ACTION_SENDTO, "smsto:".toUri()))
        result += packagesFor(pm, Intent(Intent.ACTION_VIEW, "geo:0,0?q=".toUri()))
        result += packagesFor(pm, Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME))
        result += packagesFor(pm, Intent(Settings.ACTION_SETTINGS))
        return result.toList()
    }

    private fun packagesFor(pm: PackageManager, intent: Intent): Set<String> =
        pm.queryIntentActivities(intent, 0).map { it.activityInfo.packageName }.toSet()

    private fun category(info: ApplicationInfo, browsers: Set<String>): String = when {
        info.packageName in browsers -> "browser"
        info.category == ApplicationInfo.CATEGORY_GAME -> "game"
        info.category == ApplicationInfo.CATEGORY_SOCIAL -> "social"
        info.category == ApplicationInfo.CATEGORY_VIDEO -> "video"
        CHAT_HINTS.any { info.packageName.contains(it) } -> "chat"
        else -> "other"
    }

    private fun icon(pm: PackageManager, info: ApplicationInfo): String? = runCatching {
        val bitmap = pm.getApplicationIcon(info).toBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888)
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
        "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }.getOrNull()

    private const val ICON_PX = 48
    private val CHAT_HINTS = listOf("whatsapp", "telegram", "jp.naver.line", "messenger", "discord", "signal")
}
