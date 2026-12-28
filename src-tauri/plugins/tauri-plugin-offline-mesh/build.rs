const COMMANDS: &[&str] = &[
  "get_capabilities",
  "start_nearby",
  "stop_nearby",
  "check_permissions",
  "request_permissions",
  "register_listener",
  "remove_listener",
];

fn main() {
  tauri_plugin::Builder::new(COMMANDS)
    .android_path("android")
    .build();
}
