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
import androidx.core.view.WindowInsetsAnimationCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : TauriActivity() {
  private var appWebView: WebView? = null
  private var imeViewportLayoutListener: android.view.ViewTreeObserver.OnGlobalLayoutListener? = null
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
    appWebView?.let { webView ->
      imeViewportLayoutListener?.let { listener ->
        webView.viewTreeObserver.takeIf { it.isAlive }?.removeOnGlobalLayoutListener(listener)
      }
    }
    imeViewportLayoutListener = null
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

  /**
   * Android 15+ keeps the edge-to-edge activity window full height when the
   * IME opens. Observe IME insets on the WebView and also read root insets during
   * global layout: edge-to-edge dispatch can skip the child listener. Resize the
   * native WebView itself and clear handled insets for Chromium.
   */
  private fun installImeViewportHandling(webView: WebView) {
    val safeAreaTypes =
      WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
    val imeType = WindowInsetsCompat.Type.ime()

    fun applyInsets(insets: WindowInsetsCompat) {
      if (appWebView !== webView) return

      val safeAreas = insets.getInsets(safeAreaTypes)
      val imeInsets = insets.getInsets(imeType)
      val appliedBottom = maxOf(safeAreas.bottom, imeInsets.bottom)
      val parent = webView.parent as? android.view.ViewGroup ?: return
      val params = webView.layoutParams as? android.view.ViewGroup.MarginLayoutParams ?: return
      if (parent.height <= 0) return

      params.leftMargin = safeAreas.left
      params.topMargin = safeAreas.top
      params.rightMargin = safeAreas.right
      params.bottomMargin = appliedBottom
      params.height = (
        parent.height - parent.paddingTop - parent.paddingBottom -
          safeAreas.top - appliedBottom
        ).coerceAtLeast(0)
      webView.layoutParams = params

      Log.i(
        "NovaImeInsets",
        "safe=$safeAreas ime=$imeInsets appliedBottom=$appliedBottom " +
          "parent=${parent.width}x${parent.height} webView=${webView.width}x${webView.height} " +
          "targetHeight=${params.height}",
      )
    }

    // Tauri's decor/root view does not reliably dispatch IME insets on
    // Android 15+ edge-to-edge windows. Observe them on the actual WebView,
    // after Tauri has created and attached it, then resize that view directly.
    ViewCompat.setOnApplyWindowInsetsListener(webView) { _, insets ->
      applyInsets(insets)
      // The native WebView bounds now account for system bars and IME.
      // Clear those offsets before Chromium receives them to avoid double
      // shrinking its CSS viewport.
      WindowInsetsCompat.Builder(insets)
        .setInsets(safeAreaTypes, Insets.NONE)
        .setInsets(imeType, Insets.NONE)
        .build()
    }

    ViewCompat.setWindowInsetsAnimationCallback(
      webView,
      object : WindowInsetsAnimationCompat.Callback(
        WindowInsetsAnimationCompat.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE,
      ) {
        override fun onProgress(
          insets: WindowInsetsCompat,
          runningAnimations: MutableList<WindowInsetsAnimationCompat>,
        ): WindowInsetsCompat {
          applyInsets(insets)
          return insets
        }
      },
    )

    // Some Android 15 edge-to-edge/Tauri combinations update rootWindowInsets
    // without dispatching onApplyWindowInsets to the WebView. Global layout is
    // triggered by the IME transition, so read the root snapshot as a fallback.
    val layoutListener = android.view.ViewTreeObserver.OnGlobalLayoutListener {
      if (appWebView === webView) {
        val rootInsets = ViewCompat.getRootWindowInsets(webView)
        if (rootInsets != null) {
          applyInsets(rootInsets)
          Log.i(
            "NovaImeInsetsFallback",
            "imeVisible=${rootInsets.isVisible(imeType)} ime=${rootInsets.getInsets(imeType)} " +
              "root=${webView.rootView.width}x${webView.rootView.height}",
          )
        } else {
          Log.w("NovaImeInsetsFallback", "rootWindowInsets unavailable during global layout")
        }
      }
    }
    imeViewportLayoutListener = layoutListener
    webView.viewTreeObserver.addOnGlobalLayoutListener(layoutListener)
    webView.post {
      if (appWebView === webView) ViewCompat.requestApplyInsets(webView)
    }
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
  }
}
