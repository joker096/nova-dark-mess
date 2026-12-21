package com.messanger.e2e

import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Rect
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.WindowManager
import android.webkit.WebView
import java.util.Locale
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : TauriActivity() {
  private var appWebView: WebView? = null
  private val fontScaleMonitorHandler = Handler(Looper.getMainLooper())
  private var fontScaleMonitor: Runnable? = null
  private val fontScaleMonitorIntervalMs = 2_000L

  private val trustedAppWebViewHosts = setOf(
    "tauri.localhost",
    "localhost",
    "127.0.0.1",
    "10.0.2.2",
  )

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    appWebView = webView
    retrySystemFontScaleUntilAppPageReady(webView, attemptsRemaining = 40)
    startSystemFontScaleMonitor(webView)
  }

  /**
   * Re-apply the native system font scale when the trusted Tauri document is
   * navigated or reloaded. A WebViewClient wrapper would replace Tauri's own
   * navigation/protocol handling, so this lightweight main-thread monitor
   * checks only the trusted app document and updates only when the CSS value
   * is missing or stale. It does not install a JavaScript bridge.
   */
  private fun startSystemFontScaleMonitor(webView: WebView) {
    stopSystemFontScaleMonitor()
    val monitor = object : Runnable {
      override fun run() {
        if (appWebView !== webView) return

        if (!isTrustedAppPage(webView.url)) {
          fontScaleMonitorHandler.postDelayed(this, 500L)
          return
        }

        val configuredScale = resources.configuration.fontScale
        val safeScale = if (configuredScale.isFinite() && configuredScale > 0f) {
          configuredScale
        } else {
          1f
        }
        val expectedScale = String.format(Locale.US, "%.3f", safeScale)
        val checkScript = """
          (() => {
            const root = document.documentElement;
            if (!root || document.readyState === 'loading') return false;
            const stored = root.style.getPropertyValue('--nova-system-font-scale');
            const current = stored === '' ? NaN : Number(stored);
            return !Number.isFinite(current) || Math.abs(current - $expectedScale) > 0.001;
          })();
        """.trimIndent()

        webView.evaluateJavascript(checkScript) { needsUpdate ->
          if (appWebView !== webView) return@evaluateJavascript
          if (needsUpdate == "true") {
            applySystemFontScale(webView, safeScale)
          }
          fontScaleMonitorHandler.postDelayed(this, fontScaleMonitorIntervalMs)
        }
      }
    }
    fontScaleMonitor = monitor
    fontScaleMonitorHandler.postDelayed(monitor, 500L)
  }

  private fun stopSystemFontScaleMonitor() {
    fontScaleMonitor?.let(fontScaleMonitorHandler::removeCallbacks)
    fontScaleMonitor = null
  }

  private fun isTrustedAppPage(url: String?): Boolean {
    val uri = url?.let(Uri::parse) ?: return false
    val scheme = uri.scheme?.lowercase(Locale.ROOT) ?: return false
    val host = uri.host?.lowercase(Locale.ROOT) ?: return false
    return (scheme == "http" || scheme == "https") && host in trustedAppWebViewHosts
  }

  private fun retrySystemFontScaleUntilAppPageReady(
    webView: WebView,
    attemptsRemaining: Int,
  ) {
    webView.post {
      val url = webView.url
      if (isTrustedAppPage(url)) {
        // Read the current configuration at the time the trusted page becomes ready.
        applySystemFontScale(webView, resources.configuration.fontScale)
      } else if (attemptsRemaining > 0) {
        webView.postDelayed(
          { retrySystemFontScaleUntilAppPageReady(webView, attemptsRemaining - 1) },
          100L,
        )
      }
    }
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    appWebView?.let { webView -> applySystemFontScale(webView, newConfig.fontScale) }
  }

  override fun onDestroy() {
    stopSystemFontScaleMonitor()
    appWebView = null
    super.onDestroy()
  }

  private fun applySystemFontScale(webView: WebView, fontScale: Float) {
    val scale = if (fontScale.isFinite() && fontScale > 0f) fontScale else 1f
    if (!isTrustedAppPage(webView.url)) return

    val scaleValue = String.format(Locale.US, "%.3f", scale)
    webView.post {
      if (!isTrustedAppPage(webView.url)) return@post

      // Apply the OS font scale only to the trusted Tauri app document. This avoids
      // WebSettings.textZoom double-scaling and does not expose a JS bridge to frames.
      webView.evaluateJavascript(
        """
          (() => {
            const root = document.documentElement;
            if (!root) return;
            root.style.setProperty('--nova-system-font-scale', '$scaleValue');
            window.dispatchEvent(new Event('nova:system-font-scale-change'));
          })();
        """.trimIndent(),
        null,
      )
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // Keep the activity in resize mode even when edge-to-edge is enabled.
    // Android 15 otherwise may leave the WebView at its pre-IME height.
    window.clearFlags(
      WindowManager.LayoutParams.FLAG_FULLSCREEN or
        WindowManager.LayoutParams.FLAG_ALT_FOCUSABLE_IM or
        WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
    )
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    Log.d(
      "NovaImeInsets",
      "windowFlags=" + window.attributes.flags +
        " softInputMode=" + window.attributes.softInputMode,
    )

    // Status/navigation bar strips inherit the window background.
    window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#090A0E")))

    // The app canvas is always dark, so system bar icons must stay light even
    // when the device itself is set to a light theme.
    WindowInsetsControllerCompat(window, window.decorView).apply {
      isAppearanceLightStatusBars = false
      isAppearanceLightNavigationBars = false
      show(WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.navigationBars())
    }

    // Keep the webview out from under the status bar, cutout and gesture bar.
    // Chrome WebViews before 140 report zero for env(safe-area-inset-*), so the
    // shell applies the same insets natively and the CSS side zeroes its own
    // safe-area variables (see native-safe-insets in index.css).
    val content = findViewById<android.view.View>(android.R.id.content)
    val safeAreaTypes =
      WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
    var lastSafeAreas = Insets.NONE
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val safeAreas = insets.getInsets(safeAreaTypes)
      lastSafeAreas = safeAreas
      val imeType = WindowInsetsCompat.Type.ime()
      val imeInsets = insets.getInsets(imeType)
      Log.d("NovaImeInsets", "safeBottom=${safeAreas.bottom} imeBottom=${imeInsets.bottom} content=${view.width}x${view.height}")
      // With edge-to-edge enabled, Android 15+ reports IME insets instead of
      // shrinking the content automatically. Apply the larger bottom inset to
      // the native container so the WebView viewport moves above the keyboard.
      view.setPadding(
        safeAreas.left,
        safeAreas.top,
        safeAreas.right,
        maxOf(safeAreas.bottom, imeInsets.bottom),
      )
      // Zero every inset already applied natively before dispatching to WebView;
      // this prevents duplicate safe-area/IME padding while preserving updates.
      WindowInsetsCompat.Builder(insets)
        .setInsets(safeAreaTypes, Insets.NONE)
        .setInsets(imeType, Insets.NONE)
        .build()
    }
    content.post { ViewCompat.requestApplyInsets(content) }

    // Some Android 15 emulator/device combinations report zero IME insets
    // while the keyboard is visibly overlaying an edge-to-edge activity.
    // Fall back to the window's visible display frame so the WebView still
    // receives a smaller content area and keeps the composer above the IME.
    val decor = window.decorView
    val visibleFrame = Rect()
    decor.viewTreeObserver.addOnGlobalLayoutListener {
      if (!decor.isAttachedToWindow || !content.isAttachedToWindow) return@addOnGlobalLayoutListener

      decor.getWindowVisibleDisplayFrame(visibleFrame)
      val rootHeight = decor.rootView.height
      val overlap = (rootHeight - visibleFrame.bottom).coerceAtLeast(0)
      val keyboardThreshold = (rootHeight * 0.15f).toInt()
      val keyboardOverlap = if (overlap > keyboardThreshold) overlap else 0
      val currentInsets = ViewCompat.getRootWindowInsets(decor)
      val currentSafeAreas = currentInsets?.getInsets(safeAreaTypes) ?: lastSafeAreas
      val currentImeBottom = currentInsets?.getInsets(WindowInsetsCompat.Type.ime())?.bottom ?: 0
      val bottom = maxOf(currentSafeAreas.bottom, currentImeBottom, keyboardOverlap)
      if (
        content.paddingLeft != currentSafeAreas.left ||
        content.paddingTop != currentSafeAreas.top ||
        content.paddingRight != currentSafeAreas.right ||
        content.paddingBottom != bottom
      ) {
        content.setPadding(
          currentSafeAreas.left,
          currentSafeAreas.top,
          currentSafeAreas.right,
          bottom,
        )
      }
      Log.d(
        "NovaImeInsets",
        "rootHeight=" + rootHeight + " visibleBottom=" + visibleFrame.bottom +
          " overlap=" + overlap + " imeBottom=" + currentImeBottom + " appliedBottom=" + bottom,
      )
    }
  }
}
