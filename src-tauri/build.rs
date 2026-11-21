/// Fills `{{MINI_APP_ORIGINS}}` in `tauri.conf.json` with the operator's
/// Mini App allowlist (`VITE_MINI_APP_ORIGINS=https://a.example,...`), the
/// same list `vite.config.ts` puts in the browser CSP. Unset or invalid entries
/// leave the placeholder empty, so `frame-src` keeps only `'self'` and `blob:`.
fn mini_app_origins() {
  println!("cargo:rerun-if-env-changed=VITE_MINI_APP_ORIGINS");
  let raw = std::env::var("VITE_MINI_APP_ORIGINS").unwrap_or_default();
  let origins: Vec<String> = raw
    .split(',')
    .filter_map(|value| {
      let value = value.trim();
      let (scheme, rest) = value.split_once("://")?;
      if scheme != "https" && scheme != "http" {
        return None;
      }
      // Reject credentials and anything with a path/query/fragment.
      let host = rest.trim_end_matches('/');
      if host.is_empty() || host.contains(['/', '?', '#', '@', ' ']) {
        return None;
      }
      Some(format!("{scheme}://{host}"))
    })
    .collect();
  println!("cargo:rustc-env=MINI_APP_ORIGINS={}", origins.join(" "));
}

fn main() {
  mini_app_origins();
  tauri_build::build()
}
