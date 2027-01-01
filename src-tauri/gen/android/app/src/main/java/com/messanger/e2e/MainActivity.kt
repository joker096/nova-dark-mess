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
import android.os.Build
import java.util.Locale
import androidx.activity.enableEdgeToEdge
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsAnimationCompat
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
    Log.i(
      "NovaImeInsetsLifecycle",
      "onWebViewCreate attached=${webView.isAttachedToWindow} parent=${webView.parent} size=${webView.width}x${webView.height}",
    )
    appWebView = webView
    // Wry calls onWebViewCreate() before setContentView(webView). Defer inset
    // installation until this callback returns and Wry has attached the WebView.
    webView.post {
      val content = findViewById<android.view.View>(android.R.id.content)
      Log.i(
        "NovaImeInsetsLifecycle",
        "deferred install webViewAttached=${webView.isAttachedToWindow} parent=${webView.parent} " +
          "contentAttached=${content?.isAttachedToWindow} contentSize=${content?.width}x${content?.height}",
      )
      if (appWebView === webView) installImeInsetsHandling()
    }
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

  /**
   * Install after Wry attaches its WebView. Intercept insets at the decor root,
   * before AppCompat/WebView can consume the IME geometry, then resize the
   * content root so the measured WebView viewport follows the keyboard.
   */
  private fun installImeInsetsHandling() {
    val content = findViewById<android.view.View>(android.R.id.content)
    val decor = window.decorView
    val safeAreaTypes =
      WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
    val imeType = WindowInsetsCompat.Type.ime()

    fun applyContentInsets(insets: WindowInsetsCompat, source: String): WindowInsetsCompat {
      val safeAreas = insets.getInsets(safeAreaTypes)
      val imeInsets = insets.getInsets(imeType)
      val appliedBottom = maxOf(safeAreas.bottom, imeInsets.bottom)
      content.setPadding(safeAreas.left, safeAreas.top, safeAreas.right, appliedBottom)
      val platformRootInsets = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) decor.rootWindowInsets else null
      val platformIme = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        platformRootInsets?.getInsets(android.view.WindowInsets.Type.ime())
      } else null
      val platformImeVisible = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        platformRootInsets?.isVisible(android.view.WindowInsets.Type.ime())
      } else null
      Log.i(
        "NovaImeInsetsContent",
        "source=$source compatVisible=${insets.isVisible(imeType)} compatIme=$imeInsets " +
          "platformVisible=$platformImeVisible platformIme=$platformIme " +
          "safe=$safeAreas decor=${decor.width}x${decor.height} content=${content.width}x${content.height} " +
          "padding=${content.paddingLeft},${content.paddingTop},${content.paddingRight},${content.paddingBottom} " +
          "webView=${appWebView?.width}x${appWebView?.height}",
      )
      return WindowInsetsCompat.Builder(insets)
        .setInsets(safeAreaTypes, Insets.NONE)
        .setInsets(imeType, Insets.NONE)
        .build()
    }

    // The decor root sees the platform insets before the WebView subtree.
    // Consuming them here prevents a second, conflicting resize downstream.
    ViewCompat.setOnApplyWindowInsetsListener(decor) { _, insets ->
      applyContentInsets(insets, "apply")
    }
    ViewCompat.setWindowInsetsAnimationCallback(
      decor,
      object : WindowInsetsAnimationCompat.Callback(
        WindowInsetsAnimationCompat.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE,
      ) {
        override fun onProgress(
          insets: WindowInsetsCompat,
          runningAnimations: MutableList<WindowInsetsAnimationCompat>,
        ): WindowInsetsCompat = applyContentInsets(insets, "animation")
      },
    )
    decor.post {
      Log.i(
        "NovaImeInsetsInstall",
        "decor attached=${ViewCompat.isAttachedToWindow(decor)} size=${decor.width}x${decor.height} " +
          "contentAttached=${ViewCompat.isAttachedToWindow(content)} contentSize=${content.width}x${content.height}",
      )
      ViewCompat.requestApplyInsets(decor)
    }
  }
  override fun onCreate(savedInstanceState: Bundle?) {
    Log.i("NovaImeInsetsLifecycle", "onCreate before super; decorAttached=${window.decorView.isAttachedToWindow}")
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
