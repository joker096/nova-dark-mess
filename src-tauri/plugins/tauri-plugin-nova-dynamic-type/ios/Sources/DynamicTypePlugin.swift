import Tauri
import UIKit
import WebKit

/// Converts UIKit's Dynamic Type category into a scale relative to the
/// standard iOS body-text category. The web app multiplies this by its own
/// saved font preference, so the two controls remain independent.
enum NovaDynamicTypeScale {
  static let baselineFontSize: CGFloat = 17

  static func factor(for category: UIContentSizeCategory) -> CGFloat {
    let metrics = UIFontMetrics(forTextStyle: .body)
    let baselineTraits = UITraitCollection(preferredContentSizeCategory: .large)
    let categoryTraits = UITraitCollection(preferredContentSizeCategory: category)

    let baseline = metrics.scaledValue(
      for: baselineFontSize,
      compatibleWith: baselineTraits
    )
    let scaled = metrics.scaledValue(
      for: baselineFontSize,
      compatibleWith: categoryTraits
    )

    guard baseline.isFinite, baseline > 0, scaled.isFinite, scaled > 0 else {
      return 1
    }

    // Keep malformed or unexpected UIKit values from making the WebView
    // unusable. Accessibility categories remain well below this safety cap.
    return min(max(scaled / baseline, 0.5), 4.0)
  }
}

final class DynamicTypePlugin: Plugin {
  private weak var webview: WKWebView?
  private var contentSizeObserver: NSObjectProtocol?
  private var loadingObservation: NSKeyValueObservation?

  @objc public override func load(webview: WKWebView) {
    self.webview = webview

    // load(webview:) can run while the initial document is still navigating.
    // Re-apply as soon as the main Tauri document finishes loading, and after
    // later navigations, without replacing Tauri's WKNavigationDelegate.
    loadingObservation = webview.observe(\.isLoading, options: [.initial, .new]) {
      [weak self] observedWebView, _ in
      guard !observedWebView.isLoading else { return }
      self?.applySystemFontScale(to: observedWebView)
    }

    contentSizeObserver = NotificationCenter.default.addObserver(
      forName: UIContentSizeCategory.didChangeNotification,
      object: nil,
      queue: .main
    ) { [weak self] _ in
      guard let webview = self?.webview else { return }
      self?.applySystemFontScale(to: webview)
    }

    applySystemFontScale(to: webview)
  }

  deinit {
    loadingObservation?.invalidate()
    if let contentSizeObserver {
      NotificationCenter.default.removeObserver(contentSizeObserver)
    }
  }

  /// The WKWebView is inset above the iOS home-indicator area. Its parent
  /// UIKit view remains visible below the WebView, so give the native view
  /// hierarchy the same canvas color as the web app instead of UIKit's white
  /// default. This does not alter safe-area sizing or touch handling.
  private func applyNativeCanvasBackground(to webview: WKWebView) {
    let canvas = UIColor(
      red: 7.0 / 255.0,
      green: 19.0 / 255.0,
      blue: 33.0 / 255.0,
      alpha: 1
    )
    webview.backgroundColor = canvas
    webview.scrollView.backgroundColor = canvas

    var ancestor = webview.superview
    while let view = ancestor {
      view.backgroundColor = canvas
      ancestor = view.superview
    }
  }

  private func applySystemFontScale(to webview: WKWebView) {
    applyNativeCanvasBackground(to: webview)
    guard Self.isTrustedAppDocument(webview.url) else { return }

    let category = UIApplication.shared.preferredContentSizeCategory
    let factor = NovaDynamicTypeScale.factor(for: category)
    guard factor.isFinite, factor > 0 else { return }

    // The value is generated from UIKit as a finite number, not read from page
    // input. A POSIX locale guarantees a dot decimal separator for CSS.
    let cssNumber = String(
      format: "%.4f",
      locale: Locale(identifier: "en_US_POSIX"),
      Double(factor)
    )
    let script = """
      (() => {
        const root = document.documentElement;
        if (!root) return;
        root.style.setProperty('--nova-system-font-scale', '\(cssNumber)');
        window.dispatchEvent(new Event('nova:system-font-scale-change'));
        const body = document.body;
        const viewportWidth = root.clientWidth;
        const contentWidth = Math.max(root.scrollWidth, body?.scrollWidth ?? 0);
        const onboarding = document.querySelector('[data-testid="onboarding-wizard"]');
        let onboardingWelcome = null;
        if (onboarding instanceof HTMLElement) {
          const onboardingStyle = getComputedStyle(onboarding);
          const scrollHeight = onboarding.scrollHeight;
          const clientHeight = onboarding.clientHeight;
          const maxScrollTop = Math.max(0, scrollHeight - clientHeight);
          const originalScrollTop = onboarding.scrollTop;
          if (maxScrollTop > 1) onboarding.scrollTop = maxScrollTop;
          const viewport = onboarding.getBoundingClientRect();
          const actionReachable = (testId) => {
            const control = onboarding.querySelector('[data-testid="' + testId + '"]');
            if (!(control instanceof HTMLElement)) return false;
            const rect = control.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 &&
              rect.top >= viewport.top - 1 && rect.bottom <= viewport.bottom + 1;
          };
          const reachedScrollEnd = maxScrollTop <= 1 || onboarding.scrollTop >= maxScrollTop - 1;
          const createReachableAtEnd = actionReachable('onboarding-create');
          const restoreReachableAtEnd = actionReachable('onboarding-welcome-restore');
          onboarding.scrollTop = originalScrollTop;
          onboardingWelcome = {
            overflowY: onboardingStyle.overflowY,
            scrollHeight,
            clientHeight,
            maxScrollTop,
            canScrollVertically: maxScrollTop > 1 &&
              (onboardingStyle.overflowY === 'auto' || onboardingStyle.overflowY === 'scroll') &&
              reachedScrollEnd,
            createReachableAtEnd,
            restoreReachableAtEnd
          };
        }
        return JSON.stringify({
          systemScale: root.style.getPropertyValue('--nova-system-font-scale'),
          rootFontSize: getComputedStyle(root).fontSize,
          viewportWidth,
          contentWidth,
          horizontalOverflow: contentWidth > viewportWidth + 1,
          onboardingWelcome
        });
      })();
      """

    DispatchQueue.main.async { [weak webview] in
      guard let webview, Self.isTrustedAppDocument(webview.url) else { return }
      webview.evaluateJavaScript(script) { result, error in
        if let error {
          NSLog("[Nova Dynamic Type] Could not update the trusted WebView: %@", error.localizedDescription)
          return
        }
        #if DEBUG
        let metrics = result as? String ?? "{}"
        NSLog(
          "[Nova Dynamic Type] applied category=%@ factor=%.4f metrics=%@",
          category.rawValue,
          Double(factor),
          metrics
        )
        #endif
      }
    }
  }

  /// Restrict updates to Tauri's local application origin. evaluateJavaScript
  /// runs in the main frame; no message handler or native JS bridge is installed.
  private static func isTrustedAppDocument(_ url: URL?) -> Bool {
    guard
      let url,
      let scheme = url.scheme?.lowercased(),
      let host = url.host?.lowercased()
    else {
      return false
    }

    switch (scheme, host) {
    case ("tauri", "localhost"),
         ("http", "tauri.localhost"),
         ("https", "tauri.localhost"),
         ("http", "localhost"),
         ("https", "localhost"),
         ("http", "127.0.0.1"),
         ("https", "127.0.0.1"):
      return true
    default:
      return false
    }
  }
}

@_cdecl("init_plugin_nova_dynamic_type")
public func initPlugin() -> Plugin {
  DynamicTypePlugin()
}