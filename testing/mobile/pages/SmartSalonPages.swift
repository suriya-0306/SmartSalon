import XCTest

/// Page Object Model for Smart Salon iOS SwiftUI screens.
struct LoginScreen {
    let app: XCUIApplication

    var rolePicker: XCUIElement { app.buttons["Select Role"].firstMatch }
    var emailField: XCUIElement { app.textFields["E-Mail"].firstMatch }
    var passwordField: XCUIElement { app.secureTextFields["Password"].firstMatch }
    var loginButton: XCUIElement { app.buttons["Log In"].firstMatch }
    var signUpButton: XCUIElement { app.buttons["Sign Up"].firstMatch }
    var resetPasswordButton: XCUIElement { app.buttons["Reset Password?"].firstMatch }
}

struct SignUpScreen {
    let app: XCUIApplication

    var usernameField: XCUIElement { app.textFields["Username"].firstMatch }
    var emailField: XCUIElement { app.textFields["E-Mail"].firstMatch }
    var phoneField: XCUIElement { app.textFields["Phone Number"].firstMatch }
    var passwordField: XCUIElement { app.secureTextFields["Password"].firstMatch }
    var createAccountButton: XCUIElement { app.buttons["Create an Account"].firstMatch }
}

struct CustomerTabBar {
    let app: XCUIApplication

    var homeTab: XCUIElement { app.tabBars.buttons["Home"].firstMatch }
    var salonTab: XCUIElement { app.tabBars.buttons["My Salon"].firstMatch }
    var profileTab: XCUIElement { app.tabBars.buttons["Profile"].firstMatch }
}

struct BookingFlowScreen {
    let app: XCUIApplication

    var bookAppointmentButton: XCUIElement { app.buttons["Book Appointment"].firstMatch }
    var reviewBookingButton: XCUIElement { app.buttons["Review Booking"].firstMatch }
    var proceedToPaymentButton: XCUIElement { app.buttons["Proceed to Payment"].firstMatch }
    var cashOnDeliveryOption: XCUIElement { app.buttons["Cash on Delivery"].firstMatch }
}
