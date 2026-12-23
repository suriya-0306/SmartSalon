import SwiftUI

struct DeleteAccountPage: View {
    @Environment(\.dismiss) private var dismiss
    @AppStorage("userEmail") private var storedUserEmail = ""
    @AppStorage("username") private var storedUsername = ""

    @State private var isDeleting = false
    @State private var goToLogin = false
    @State private var showAlert = false
    @State private var alertMessage = ""

    private let apiBaseURL = "http://localhost/smartsalon_api/"

    private var currentUserEmail: String {
        let savedEmail = storedUserEmail.trimmingCharacters(
            in: .whitespacesAndNewlines
        )

        if !savedEmail.isEmpty {
            return savedEmail
        }

        return UserDefaults.standard.string(forKey: "user_email")?
            .trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    }

    var body: some View {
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

            VStack(spacing: 22) {
                Spacer()

                Image(systemName: "exclamationmark.triangle.fill")
                    .font(.system(size: 62))
                    .foregroundStyle(.red)

                Text("Delete Account")
                    .font(.largeTitle.weight(.bold))
                    .foregroundStyle(.black)

                Text("""
                Are you sure you want to delete your account?

                This action is permanent. Your bookings and account data will be removed.
                """)
                .font(.body)
                .multilineTextAlignment(.center)
                .foregroundStyle(.black.opacity(0.75))
                .padding(.horizontal, 28)

                Spacer()

                Button(action: deleteAccount) {
                    HStack(spacing: 10) {
                        if isDeleting {
                            ProgressView()
                                .tint(.white)
                        } else {
                            Image(systemName: "trash")
                            Text("Delete My Account")
                        }
                    }
                    .font(.headline)
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(.red)
                    .clipShape(Capsule())
                }
                .padding(.horizontal, 36)
                .disabled(isDeleting)

                Button {
                    dismiss()
                } label: {
                    Text("Cancel")
                        .font(.headline)
                        .foregroundStyle(.black)
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background {
                            Capsule()
                                .stroke(.black.opacity(0.7), lineWidth: 1.5)
                        }
                }
                .padding(.horizontal, 36)
                .disabled(isDeleting)

                Spacer()
            }
            .padding(.vertical, 20)

            NavigationLink(
                destination: LoginPage(),
                isActive: $goToLogin
            ) {
                EmptyView()
            }
            .hidden()
        }
        .navigationBarBackButtonHidden(true)
        .alert("Account Deletion", isPresented: $showAlert) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(alertMessage)
        }
    }

    private func deleteAccount() {
        let email = currentUserEmail

        guard !email.isEmpty else {
            showMessage("Your login email is missing. Please log in again.")
            return
        }

        guard let url = URL(
            string: apiBaseURL + "deleteaccount.php"
        ) else {
            showMessage("The delete account URL is invalid.")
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

        var form = URLComponents()
        form.queryItems = [
            URLQueryItem(name: "email", value: email)
        ]
        request.httpBody = form.percentEncodedQuery?.data(using: .utf8)

        isDeleting = true

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isDeleting = false

                if let error {
                    showMessage(
                        "Could not send the delete request: \(error.localizedDescription)"
                    )
                    return
                }

                guard let data else {
                    showMessage("The server returned no data.")
                    return
                }

                if let httpResponse = response as? HTTPURLResponse,
                   !(200...299).contains(httpResponse.statusCode) {
                    let responseText = String(data: data, encoding: .utf8) ?? ""
                    showMessage(
                        "Delete server returned HTTP \(httpResponse.statusCode). \(String(responseText.prefix(250)))"
                    )
                    return
                }

                guard let result = try? JSONSerialization.jsonObject(
                    with: data
                ) as? [String: Any],
                let status = result["status"] as? Bool else {
                    let responseText = String(data: data, encoding: .utf8) ?? ""
                    showMessage(
                        "The server returned an invalid response: \(String(responseText.prefix(250)))"
                    )
                    return
                }

                guard status else {
                    showMessage(
                        result["message"] as? String ?? "Could not delete the account."
                    )
                    return
                }

                clearSavedLogin()
                goToLogin = true
            }
        }
        .resume()
    }

    private func clearSavedLogin() {
        storedUserEmail = ""
        storedUsername = ""

        UserDefaults.standard.removeObject(forKey: "user_id")
        UserDefaults.standard.removeObject(forKey: "user_email")
    }

    private func showMessage(_ message: String) {
        alertMessage = message
        showAlert = true
    }
}

#Preview {
    NavigationStack {
        DeleteAccountPage()
    }
}
