package com.messanger.e2e

import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.util.Log
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import android.view.WindowManager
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
    installImeViewportHandling(webView)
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

    // Tauri/edge-to-edge setup must not leave the native IME in adjustPan/overlay mode.
    // Keep the activity's WebView viewport resizable when the software keyboard opens.
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)

    // Status/navigation bar strips inherit the window background.
    window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#090A0E")))

    // The app canvas is always dark, so system bar icons must stay light even
    // when the device itself is set to a light theme.
    WindowInsetsControllerCompat(window, window.decorView).apply {
      isAppearanceLightStatusBars = false
      isAppea  /**
   * Android 15+ enforces edge-to-edge for this target SDK, so adjustResize
   * alone does not resize the activity's full-screen decor. Observe the IME
   * on the actual Tauri WebView and size that view inside its measured parent.
   */
  private fun installImeViewportHandling(webView: WebView) {
    ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
      val safeAreaTypes =
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
      val safeAreas = insets.getInsets(safeAreaTypes)
      val imeType = WindowInsetsCompat.Type.ime()
      val imeInsets = insets.getInsets(imeType)
      val appliedBottom = maxOf(safeAreas.bottom, imeInsets.bottom)
      val parent = view.parent as? android.view.ViewGroup
      val params = view.layoutParams

      if (parent != null && parent.height > 0 && params is android.view.ViewGroup.MarginLayoutParams) {
        params.leftMargin = safeAreas.left
        params.topMargin = safeAreas.top
        params.rightMargin = safeAreas.right
        params.bottomMargin = appliedBottom
        params.height = (
          parent.height - parent.paddingTop - parent.paddingBottom -
            safeAreas.top - appliedBottom
          ).coerceAtLeast(0)
        view.layoutParams = params
      }

      Log.e(
        "NovaImeInsets",
        "safe=$safeAreas ime=$imeInsets appliedBottom=$appliedBottom " +
          "parent=${parent?.width}x${parent?.height} webView=${view.width}x${view.height} " +
          "targetHeight=${params.height}",
      )

      // Insets are now reflected in the WebView's native bounds; do not apply
      // the same safe-area or IME offset a second time inside Chromium.
      WindowInsetsCompat.Builder(insets)
        .setInsets(safeAreaTypes, Insets.NONE)
        .setInsets(imeType, Insets.NONE)
        .build()
    }
    webView.post { ViewCompat.requestApplyInsets(webView) }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)

    // Keep adjustResize as a fallback on Android versions that still resize
    // the window automatically; Android 15+ is handled by WebView IME insets.
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)

    // Status/navigation bar strips inherit the window background.
    window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#090A0E")))

    // The app canvas is always dark, so system bar icons must stay light even
    // when the device itself is set to a light theme.
    WindowInsetsControllerCompat(window, window.decorView).apply {
      isAppearanceLightStatusBars = false
      isAppearanceLightNavigationBars = false
    }
  }}
    decorView.requestApplyInsets()
  }
}
