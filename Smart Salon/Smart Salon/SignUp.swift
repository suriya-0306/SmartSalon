import SwiftUI

struct SignUpPage: View {
    @Environment(\.dismiss) private var dismiss

    @State private var role = "Role"
    @State private var username = ""
    @State private var email = ""
    @State private var phone = ""
    @State private var password = ""

    @State private var isLoading = false
    @State private var showAlert = false
    @State private var alertMessage = ""

    private let roles = ["Customer", "Admin"]

    var body: some View {
        ZStack {
            LinearGradient(
                gradient: Gradient(colors: [
                    Color(red: 1.0, green: 0.76, blue: 0.88),
                    Color(red: 0.98, green: 0.60, blue: 0.78),
                    Color(red: 0.95, green: 0.42, blue: 0.65)
                ]),
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("Create an Account")
                        .font(.title2)
                        .fontWeight(.semibold)
                        .padding(.top, 40)

                    Menu {
                        ForEach(roles, id: \.self) { item in
                            Button(item) {
                                role = item
                            }
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 25)
                            .fill(Color.white.opacity(0.95))
                            .frame(height: 50)
                            .overlay {
                                HStack {
                                    Text(role)
                                    Spacer()
                                    Image(systemName: "chevron.down")
                                }
                                .padding(.horizontal)
                            }
                    }

                    TextField("User Name", text: $username)
                        .textInputAutocapitalization(.words)
                        .padding()
                        .frame(height: 50)
                        .background(Color.white.opacity(0.95))
                        .clipShape(RoundedRectangle(cornerRadius: 25))

                    HStack {
                        Image(systemName: "envelope")

                        TextField("E-Mail", text: $email)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .keyboardType(.emailAddress)
                    }
                    .padding()
                    .frame(height: 50)
                    .background(Color.white.opacity(0.95))
                    .clipShape(RoundedRectangle(cornerRadius: 25))

                    HStack {
                        Image(systemName: "phone")

                        TextField("Phone", text: $phone)
                            .keyboardType(.phonePad)
                    }
                    .padding()
                    .frame(height: 50)
                    .background(Color.white.opacity(0.95))
                    .clipShape(RoundedRectangle(cornerRadius: 25))

                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Image(systemName: "lock")
                            SecureField("Password", text: $password)
                        }
                        .padding()
                        .frame(height: 50)
                        .background(Color.white.opacity(0.95))
                        .clipShape(RoundedRectangle(cornerRadius: 25))

                        Text("At least 8 characters, with 1 uppercase letter, 1 number, and 1 special character.")
                            .font(.caption)
                            .foregroundColor(.black.opacity(0.75))
                            .padding(.horizontal, 8)
                    }

                    Button(action: signupUser) {
                        Group {
                            if isLoading {
                                ProgressView()
                                    .tint(.white)
                            } else {
                                Text("Join Now")
                                    .foregroundColor(.white)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(Color.black)
                        .clipShape(RoundedRectangle(cornerRadius: 30))
                    }
                    .padding(.top, 10)
                    .disabled(isLoading)

                    HStack {
                        Rectangle()
                            .frame(height: 1)
                            .opacity(0.3)

                        Text("or")
                            .opacity(0.6)

                        Rectangle()
                            .frame(height: 1)
                            .opacity(0.3)
                    }
                    .padding(.top, 6)

                    HStack {
                        Text("Already have an account?")

                        Button("Log In") {
                            dismiss()
                        }
                        .foregroundColor(.blue)
                    }
                    .font(.footnote)
                    .padding(.bottom, 30)
                }
                .padding(.horizontal, 30)
            }
        }
        .alert("Message", isPresented: $showAlert) {
            Button("OK") {
                if alertMessage.lowercased() == "signup successful" {
                    dismiss()
                }
            }
        } message: {
            Text(alertMessage)
        }
    }

    // MARK: - Signup API

    private func signupUser() {
        let trimmedUsername = username.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedPhone = phone.trimmingCharacters(in: .whitespacesAndNewlines)

        guard role != "Role",
              !trimmedUsername.isEmpty,
              !trimmedEmail.isEmpty,
              !trimmedPhone.isEmpty,
              !password.isEmpty else {
            showMessage("Please complete all fields and select a role")
            return
        }

        guard isValidPassword(password) else {
            showMessage(
                "Password must be at least 8 characters and include an uppercase letter, a number, and a special character."
            )
            return
        }

        guard let url = URL(
            string: "http://localhost/smartsalon_api/signup.php"
        ) else {
            showMessage("The signup URL is invalid")
            return
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue(
            "application/x-www-form-urlencoded",
            forHTTPHeaderField: "Content-Type"
        )
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        var form = URLComponents()
        form.queryItems = [
            URLQueryItem(name: "role", value: role.lowercased()),
            URLQueryItem(name: "username", value: trimmedUsername),
            URLQueryItem(name: "email", value: trimmedEmail),
            URLQueryItem(name: "phone", value: trimmedPhone),
            URLQueryItem(name: "password", value: password)
        ]
        request.httpBody = form.percentEncodedQuery?.data(using: .utf8)

        isLoading = true

        URLSession.shared.dataTask(with: request) { data, _, error in
            DispatchQueue.main.async {
                isLoading = false

                if let error = error {
                    showMessage("Connection failed: \(error.localizedDescription)")
                    return
                }

                guard let data = data else {
                    showMessage("The server returned no data")
                    return
                }

                guard let result = try? JSONSerialization.jsonObject(
                    with: data
                ) as? [String: Any] else {
                    let responseText = String(data: data, encoding: .utf8)
                        ?? "(empty response)"
                    showMessage(
                        "Server did not return JSON: \(String(responseText.prefix(400)))"
                    )
                    return
                }

                let succeeded = result["status"] as? Bool == true
                let message = result["message"] as? String
                    ?? (succeeded ? "Signup successful" : "Signup failed")

                showMessage(message)
            }
        }.resume()
    }

    // MARK: - Password Validation

    private func isValidPassword(_ value: String) -> Bool {
        let hasMinimumLength = value.count >= 8
        let hasUppercase = value.rangeOfCharacter(from: .uppercaseLetters) != nil
        let hasNumber = value.rangeOfCharacter(from: .decimalDigits) != nil

        let specialCharacters = CharacterSet.punctuationCharacters
            .union(.symbols)
        let hasSpecialCharacter =
            value.rangeOfCharacter(from: specialCharacters) != nil

        let hasNoWhitespace =
            value.rangeOfCharacter(from: .whitespacesAndNewlines) == nil

        return hasMinimumLength
            && hasUppercase
            && hasNumber
            && hasSpecialCharacter
            && hasNoWhitespace
    }

    private func showMessage(_ message: String) {
        alertMessage = message
        showAlert = true
    }
}

struct SignUpPage_Previews: PreviewProvider {
    static var previews: some View {
        SignUpPage()
    }
}
