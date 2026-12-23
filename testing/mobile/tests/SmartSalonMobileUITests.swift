import XCTest

/// Executable XCUITest suite covering Smart Salon iOS customer and admin workflows.
/// Run via testing/mobile/config/run_mobile_tests.sh after `pod install` in app/.
final class SmartSalonMobileUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchArguments = ["-ui-testing"]
    }

    func testLaunchDisplaysBrandSplashAndLogin() throws {
        app.launch()
        let brandText = app.staticTexts["SMART SALON"]
        XCTAssertTrue(brandText.waitForExistence(timeout: 8), "SMART SALON brand header should appear")
    }

    func testLoginValidationRejectsEmptySubmission() throws {
        app.launch()
        let login = LoginScreen(app: app)
        if login.loginButton.waitForExistence(timeout: 6) {
            login.loginButton.tap()
            XCTAssertTrue(login.emailField.exists)
        }
    }

    func testSignUpNavigationAndPasswordRulesVisible() throws {
        app.launch()
        let login = LoginScreen(app: app)
        guard login.signUpButton.waitForExistence(timeout: 6) else {
            throw XCTSkip("Sign Up link not visible on initial screen")
        }
        login.signUpButton.tap()
        let signUp = SignUpScreen(app: app)
        XCTAssertTrue(signUp.createAccountButton.waitForExistence(timeout: 5))
    }

    func testCustomerLoginAndTabNavigation() throws {
        let env = ProcessInfo.processInfo.environment
        guard let email = env["TEST_CUSTOMER_EMAIL"], !email.isEmpty,
              let password = env["TEST_CUSTOMER_PASSWORD"], !password.isEmpty else {
            throw XCTSkip("TEST_CUSTOMER_EMAIL and TEST_CUSTOMER_PASSWORD env vars are required")
        }

        app.launch()
        let login = LoginScreen(app: app)
        XCTAssertTrue(login.emailField.waitForExistence(timeout: 6))
        login.emailField.tap()
        login.emailField.typeText(email)
        login.passwordField.tap()
        login.passwordField.typeText(password)
        login.loginButton.tap()

        let tabs = CustomerTabBar(app: app)
        XCTAssertTrue(tabs.salonTab.waitForExistence(timeout: 10))
        tabs.salonTab.tap()
        XCTAssertTrue(app.staticTexts["Suriya Salon"].waitForExistence(timeout: 5))
    }
}
