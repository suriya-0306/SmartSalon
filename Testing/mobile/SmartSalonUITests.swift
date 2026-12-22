import Testing
import XCUIAutomation

@MainActor
struct SmartSalonUITests {
    @Test
    func appLaunches() {
        let app = XCUIApplication()
        app.launch()

        #expect(
            app.wait(for: .runningForeground, timeout: 5),
            "Smart Salon should launch and appear on screen."
        )

        #expect(
            app.windows.firstMatch.waitForExistence(timeout: 5),
            "The app should display a window after launching."
        )
    }
}
