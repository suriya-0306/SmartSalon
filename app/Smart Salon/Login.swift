import SwiftUI

struct LoginPage: View {
    @State private var email = ""
    @State private var password = ""
    @State private var role = "Select Role"

    @State private var goCustomerHome = false
    @State private var goAdminHome = false
    @State private var goSignUp = false
    @State private var goReset = false

    @State private var showEmailError = false
    @State private var showPasswordError = false

    @State private var isLoading = false
    @State private var showAlert = false
    @State private var alertMessage = ""

    @AppStorage("userEmail") private var userEmail = ""
    @AppStorage("username") private var username = ""

    private let roles = ["Customer", "Admin"]

    var body: some View {
        NavigationStack {
            ZStack {
                LinearGradient(
                    gradient: Gradient(colors: [
                        Color(red: 1.0, green: 0.76, blue: 0.88),
                        Color(red: 0.98, green: 0.60, blue: 0.78),
                        Color(red: 0.95, green: 0.42, blue: 0.65)
                    ]),
                    startPoint: .top,
                    endPoint: .bottom
                )
                .ignoresSafeArea()

                VStack(alignment: .leading, spacing: 12) {
                    Text("SMART\nSALON")
                        .font(.largeTitle)
                        .fontWeight(.bold)

                    Text("Best Stylist For You")
                        .opacity(0.7)
                        .padding(.bottom, 20)

                    Menu {
                        ForEach(roles, id: \.self) { item in
                            Button(item) {
                                role = item
                            }
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 25)
                            .fill(Color.white)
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

                    HStack {
                        Image(systemName: "envelope")

                        TextField("E-Mail", text: $email)
                            .foregroundColor(.black)
                            .keyboardType(.emailAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                    }
                    .padding()
                    .background(Color.white)
                    .clipShape(RoundedRectangle(cornerRadius: 25))

                    if showEmailError {
                        Text("Enter a valid email address")
                            .font(.caption)
                            .foregroundColor(.red)
                            .padding(.leading, 8)
                    }

                    HStack {
                        Image(systemName: "lock")
                        SecureField("Password", text: $password)
                    }
                    .padding()
                    .background(Color.white)
                    .clipShape(RoundedRectangle(cornerRadius: 25))

                    if showPasswordError {
                        Text("Enter your password")
                            .font(.caption)
                            .foregroundColor(.red)
                            .padding(.leading, 8)
                    }

                    HStack {
                        Spacer()

                        Button("Reset Password?") {
                            goReset = true
                        }
                        .foregroundColor(.blue)
                    }

                    Button(action: loginUser) {
                        Group {
                            if isLoading {
                                ProgressView()
                                    .tint(.white)
                            } else {
                                Text("Log In")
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
                        Spacer()
                        Text("Don’t have an account?")

                        Button("Sign Up") {
                            goSignUp = true
                        }
                        .fontWeight(.semibold)

                        Spacer()
                    }
                    .padding(.top, 10)

                    Spacer()
                }
                .padding(.horizontal, 30)
                .padding(.top, 60)

                NavigationLink(
                    destination: Tabbar(),
                    isActive: $goCustomerHome
                ) {
                    EmptyView()
                }
                .hidden()

                NavigationLink(
                    destination: AdminMainView(),
                    isActive: $goAdminHome
                ) {
                    EmptyView()
                }
                .hidden()

                NavigationLink(
                    destination: SignUpPage(),
                    isActive: $goSignUp
                ) {
                    EmptyView()
                }
                .hidden()

                NavigationLink(
                    destination: ResetPasswordView(),
                    isActive: $goReset
                ) {
                    EmptyView()
                }
                .hidden()
            }
            .navigationBarBackButtonHidden(true)
            .alert("Message", isPresented: $showAlert) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(alertMessage)
            }
        }
    }

    // MARK: - Login API

    private func loginUser() {
        showEmailError = false
        showPasswordError = false

        guard roles.contains(role) else {
            showMessage("Please select a role")
            return
        }

        let trimmedEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)

        guard isValidEmail(trimmedEmail) else {
            showEmailError = true
            return
        }

        guard !password.isEmpty else {
            showPasswordError = true
            return
        }

        guard let url = URL(
            string: "http://localhost/smartsalon_api/login.php"
        ) else {
            showMessage("The login URL is invalid")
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
            URLQueryItem(name: "email", value: trimmedEmail),
            URLQueryItem(name: "password", value: password),
            URLQueryItem(name: "role", value: role.lowercased())
        ]
        request.httpBody = form.percentEncodedQuery?.data(using: .utf8)

        isLoading = true

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isLoading = false

                if let error = error {
                    showMessage(
                        "Connection failed: \(error.localizedDescription)"
                    )
                    return
                }

                guard let data = data else {
                    showMessage("The server returned no data")
                    return
                }

                let statusCode = (response as? HTTPURLResponse)?.statusCode
                let responseText = String(data: data, encoding: .utf8) ?? ""

                guard let result = try? JSONSerialization.jsonObject(
                    with: data
                ) as? [String: Any] else {
                    let preview = String(responseText.prefix(500))
                    let codeText = statusCode.map { "HTTP \($0). " } ?? ""

                    showMessage(
                        "\(codeText)The server did not return JSON. Response: \(preview)"
                    )
                    return
                }

                guard (result["status"] as? Bool) == true else {
                    showMessage(result["message"] as? String ?? "Login failed")
                    return
                }

                let returnedRole = (
                    result["role"] as? String ?? role
                ).lowercased()

                guard returnedRole == "admin" || returnedRole == "customer" else {
                    showMessage("The server returned an unknown user role")
                    return
                }

                let userId: Int
                if let id = result["user_id"] as? Int {
                    userId = id
                } else if let idString = result["user_id"] as? String,
                          let id = Int(idString) {
                    userId = id
                } else {
                    userId = 0
                }

                UserDefaults.standard.set(userId, forKey: "user_id")
                UserDefaults.standard.set(returnedRole, forKey: "role")

                userEmail = trimmedEmail
                username = result["username"] as? String ?? "Guest"

                if returnedRole == "admin" {
                    goAdminHome = true
                } else {
                    goCustomerHome = true
                }
            }
        }.resume()
    }

    // MARK: - Validation

    private func isValidEmail(_ email: String) -> Bool {
        let pattern = #"^[A-Z0-9a-z._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"#

        return email.range(
            of: pattern,
            options: .regularExpression
        ) != nil
    }

    private func showMessage(_ message: String) {
        alertMessage = message
        showAlert = true
    }
}
