// swift-tools-version:5.5
import PackageDescription

let package = Package(
    name: "tauri-plugin-nova-dynamic-type",
    platforms: [
        .macOS(.v10_13),
        .iOS(.v15),
    ],
    products: [
        .library(
            name: "tauri-plugin-nova-dynamic-type",
            type: .static,
            targets: ["tauri-plugin-nova-dynamic-type"]),
    ],
    dependencies: [
        .package(name: "Tauri", path: "../.tauri/tauri-api")
    ],
    targets: [
        .target(
            name: "tauri-plugin-nova-dynamic-type",
            dependencies: [
                .byName(name: "Tauri")
            ],
            path: "Sources"),
        .testTarget(
            name: "DynamicTypeScaleTests",
            dependencies: ["tauri-plugin-nova-dynamic-type"],
            path: "Tests")
    ]
)
