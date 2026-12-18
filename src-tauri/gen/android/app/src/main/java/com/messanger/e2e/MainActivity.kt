package com.messanger.e2e

import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import java.util.Locale
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : TauriActivity() {
  private var appWebView: WebView? = null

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
  }

  private fun retrySystemFontScaleUntilAppPageReady(
    webView: WebView,
    attemptsRemaining: Int,
  ) {
    webView.post {
      val url = webView.url
      val uri = url?.let(Uri::parse)
      val host = uri?.host?.lowercase(Locale.ROOT)
      val isTrustedAppPage =
        (uri?.scheme == "http" || uri?.scheme == "https") &&
          host in trustedAppWebViewHosts

      if (isTrustedAppPage) {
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
    appWebView = null
    super.onDestroy()
  }

  private fun applySystemFontScale(webView: WebView, fontScale: Float) {
    val scale = if (fontScale.isFinite() && fontScale > 0f) fontScale else 1f
    val url = webView.url ?: return
    val uri = Uri.parse(url)
    if (uri.scheme != "http" && uri.scheme != "https") return
    val host = uri.host?.lowercase(Locale.ROOT) ?: return
    if (host !in trustedAppWebViewHosts) return

    val scaleValue = String.format(Locale.US, "%.3f", scale)
    webView.post {
      val currentUrl = webView.url ?: return@post
      val currentUri = Uri.parse(currentUrl)
      val currentHost = currentUri.host?.lowercase(Locale.ROOT) ?: return@post
      if ((currentUri.scheme != "http" && currentUri.scheme != "https") ||
          currentHost !in trustedAppWebViewHosts
      ) return@post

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

    // Status/navigation bar strips inherit the window background.
    window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#090A0E")))

    // The app canvas is always dark, so system bar icons must stay light even
    // when the device itself is set to a light theme.
    WindowInsetsControllerCompat(window, window.decorView).apply {
      isAppearanceLightStatusBars = false
      isAppearanceLightNavigationBars = false
    }

    // Keep the webview out from under the status bar, cutout and gesture bar.
    // Chrome WebViews before 140 report zero for env(safe-area-inset-*), so the
    // shell applies the same insets natively and the CSS side zeroes its own
    // safe-area variables (see native-safe-insets in index.css).
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
      val cutout = insets.getInsets(WindowInsetsCompat.Type.displayCutout())
      view.setPadding(
        maxOf(bars.left, cutout.left),
        maxOf(bars.top, cutout.top),
        maxOf(bars.right, cutout.right),
        maxOf(bars.bottom, cutout.bottom),
      )
      insets
    }
    content.requestApplyInsets()
  }
}
