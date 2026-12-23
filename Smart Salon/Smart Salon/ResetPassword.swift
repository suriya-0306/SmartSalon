import SwiftUI

struct ResetPasswordView: View {
    @Environment(\.dismiss) private var dismiss

    @State private var email = ""
    @State private var otp = ""
    @State private var newPassword = ""
    @State private var confirmPassword = ""

    @State private var otpSent = false
    @State private var isLoading = false
    @State private var showAlert = false
    @State private var alertMessage = ""
    @State private var resetCompleted = false

    // Simulator on the same Mac as XAMPP:
    private let baseURL = "http://localhost/smartsalon_api/"

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [
                    Color(red: 1.0, green: 0.76, blue: 0.88),
                    Color(red: 0.98, green: 0.60, blue: 0.78),
                    Color(red: 0.95, green: 0.42, blue: 0.65)
                ],
                startPoint: .top,
                endPoint: .bottom
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("Reset Password")
                        .font(.system(size: 30, weight: .bold))
                        .padding(.top, 36)

                    inputField(
                        icon: "envelope",
                        placeholder: "Email",
                        text: $email,
                        keyboard: .emailAddress
                    )
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()

                    if otpSent {
                        inputField(
                            icon: "number",
                            placeholder: "6-digit OTP",
                            text: $otp,
                            keyboard: .numberPad
                        )
                        .textContentType(.oneTimeCode)

                        secureInputField(
                            icon: "lock",
                            placeholder: "New password",
                            text: $newPassword
                        )

                        secureInputField(
                            icon: "lock",
                            placeholder: "Confirm new password",
                            text: $confirmPassword
                        )

                        Text("Use at least 8 characters, including an uppercase letter, a number, and a special character.")
                            .font(.caption)
                            .foregroundStyle(.black.opacity(0.75))
                    }

                    Button(action: submitCurrentStep) {
                        HStack {
                            if isLoading {
                                ProgressView().tint(.white)
                            } else {
                                Text(otpSent ? "Verify OTP & Update Password" : "Send OTP")
                                    .font(.system(size: 17, weight: .semibold))
                                    .foregroundStyle(.white)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: 54)
                        .background(Color.black)
                        .clipShape(RoundedRectangle(cornerRadius: 26))
                    }
                    .disabled(isLoading)

                    if otpSent {
                        Button("Send a new OTP") {
                            sendOTP()
                        }
                        .disabled(isLoading)
                    }
                }
                .padding(.horizontal, 24)
                .padding(.bottom, 30)
            }
        }
        .alert("Password Reset", isPresented: $showAlert) {
            Button("OK", role: .cancel) {
                if resetCompleted {
                    dismiss()
                }
            }
        } message: {
            Text(alertMessage)
        }
    }

    private func inputField(
        icon: String,
        placeholder: String,
        text: Binding<String>,
        keyboard: UIKeyboardType
    ) -> some View {
        HStack {
            Image(systemName: icon)
                .foregroundStyle(.gray)

            TextField(placeholder, text: text)
                .keyboardType(keyboard)
        }
        .padding()
        .frame(height: 52)
        .background(Color.white.opacity(0.95))
        .clipShape(RoundedRectangle(cornerRadius: 22))
    }

    private func secureInputField(
        icon: String,
        placeholder: String,
        text: Binding<String>
    ) -> some View {
        HStack {
            Image(systemName: icon)
                .foregroundStyle(.gray)

            SecureField(placeholder, text: text)
        }
        .padding()
        .frame(height: 52)
        .background(Color.white.opacity(0.95))
        .clipShape(RoundedRectangle(cornerRadius: 22))
    }

    private func submitCurrentStep() {
        if otpSent {
            resetPassword()
        } else {
            sendOTP()
        }
    }

    private func sendOTP() {
        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)

        guard isValidEmail(cleanEmail) else {
            showMessage("Enter a valid email address.")
            return
        }

        postForm(
            endpoint: "resetpassword.php",
            fields: ["email": cleanEmail]
        ) { result, error in
            if let error {
                showMessage(error)
                return
            }

            guard let result,
                  result["status"] as? Bool == true else {
                showMessage(result?["message"] as? String ?? "Could not send the OTP.")
                return
            }

            email = cleanEmail
            otp = ""
            otpSent = true
            showMessage(
                result["message"] as? String
                    ?? "If that email is registered, an OTP has been sent."
            )
        }
    }

    private func resetPassword() {
        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanOTP = otp.trimmingCharacters(in: .whitespacesAndNewlines)

        guard cleanOTP.range(of: #"^[0-9]{6}$"#, options: .regularExpression) != nil else {
            showMessage("Enter the 6-digit OTP from your email.")
            return
        }

        guard isValidPassword(newPassword) else {
            showMessage("Password must be at least 8 characters and include an uppercase letter, a number, and a special character.")
            return
        }

        guard newPassword == confirmPassword else {
            showMessage("The passwords do not match.")
            return
        }

        postForm(
            endpoint: "newpassword.php",
            fields: [
                "email": cleanEmail,
                "otp": cleanOTP,
                "new_password": newPassword
            ]
        ) { result, error in
            if let error {
                showMessage(error)
                return
            }

            guard let result,
                  result["status"] as? Bool == true else {
                showMessage(result?["message"] as? String ?? "Password reset failed.")
                return
            }

            resetCompleted = true
            showMessage(result["message"] as? String ?? "Password updated successfully.")
        }
    }

    private func postForm(
        endpoint: String,
        fields: [String: String],
        completion: @escaping ([String: Any]?, String?) -> Void
    ) {
        guard let url = URL(string: baseURL + endpoint) else {
            completion(nil, "The server URL is invalid.")
            return
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 30
        request.setValue(
            "application/x-www-form-urlencoded; charset=utf-8",
            forHTTPHeaderField: "Content-Type"
        )
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        var components = URLComponents()
        components.queryItems = fields.map {
            URLQueryItem(name: $0.key, value: $0.value)
        }
        request.httpBody = components.percentEncodedQuery?.data(using: .utf8)

        isLoading = true

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isLoading = false

                if let error {
                    completion(nil, "Connection failed: \(error.localizedDescription)")
                    return
                }

                if let httpResponse = response as? HTTPURLResponse,
                   !(200...299).contains(httpResponse.statusCode) {
                    let body = data.flatMap { String(data: $0, encoding: .utf8) } ?? ""
                    completion(
                        nil,
                        "Server returned HTTP \(httpResponse.statusCode). \(String(body.prefix(250)))"
                    )
                    return
                }

                guard let data else {
                    completion(nil, "The server returned no data.")
                    return
                }

                guard let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    let body = String(data: data, encoding: .utf8) ?? "(empty response)"
                    completion(nil, "Server did not return JSON: \(String(body.prefix(250)))")
                    return
                }

                completion(json, nil)
            }
        }.resume()
    }

    private func isValidEmail(_ value: String) -> Bool {
        let pattern = #"^[A-Z0-9a-z._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"#
        return value.range(of: pattern, options: .regularExpression) != nil
    }

    private func isValidPassword(_ value: String) -> Bool {
        let hasMinimumLength = value.count >= 8
        let hasUppercase = value.rangeOfCharacter(from: .uppercaseLetters) != nil
        let hasNumber = value.rangeOfCharacter(from: .decimalDigits) != nil
        let specialCharacters = CharacterSet.punctuationCharacters.union(.symbols)
        let hasSpecialCharacter = value.rangeOfCharacter(from: specialCharacters) != nil
        let hasNoWhitespace = value.rangeOfCharacter(from: .whitespacesAndNewlines) == nil

        return hasMinimumLength &&
            hasUppercase &&
            hasNumber &&
            hasSpecialCharacter &&
            hasNoWhitespace
    }

    private func showMessage(_ message: String) {
        alertMessage = message
        showAlert = true
    }
}

#Preview {
    NavigationStack {
        ResetPasswordView()
    }
}
