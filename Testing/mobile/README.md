# iOS UI automation

`SmartSalonUITests.swift` contains the current launch smoke test using Apple's XCUITest automation APIs and Swift Testing. It checks that the app reaches the foreground and displays a window.

The GitHub repository does not include the `.xcodeproj` or `.xcworkspace`, so this file cannot be discovered by an Xcode test target or run by GitHub Actions from this checkout. To execute it, add this source file to the `SmartSalonUITests` target in the Xcode project, select an iOS simulator compatible with that target's deployment version, and run **Product → Test** (⌘U). The developer reported a successful local run of the equivalent launch test.

The 300 mobile workbook cases are test scenarios. Only the launch check currently has UI automation source. Do not mark other cases automated until they have executable test code and have been run.
