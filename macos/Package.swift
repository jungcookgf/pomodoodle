// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "Pomodoodle",
    platforms: [.macOS(.v13)],
    targets: [
        .executableTarget(name: "Pomodoodle", path: "Sources/Pomodoodle")
    ]
)
