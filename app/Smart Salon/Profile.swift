import SwiftUI
import PhotosUI
import UIKit

struct ProfilePage: View {
    @State private var goLogin = false
    @State private var goBooking = false
    @State private var goToDeleteAccount = false
    @State private var showResetPassword = false

    @State private var selectedItem: PhotosPickerItem?
    @State private var profileImage: UIImage?
    @State private var isUploadingPhoto = false
    @State private var isLoadingProfile = false

    @State private var profile: UserProfile?
    @State private var showAlert = false
    @State private var alertMessage = ""

    @Environment(\.dismiss) private var dismiss

    // XAMPP must be running on this Mac, with files in htdocs/smartsalon_api.
    private let apiBaseURL = "http://localhost/smartsalon_api/"

    var body: some View {
        NavigationStack {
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

                VStack(spacing: 22) {
                    profileHeader

                    Button {
                        fetchProfile()
                    } label: {
                        Label(
                            isLoadingProfile ? "Loading…" : "Refresh Profile",
                            systemImage: "arrow.clockwise"
                        )
                        .font(.system(size: 16, weight: .medium))
                        .foregroundStyle(.black)
                    }
                    .disabled(isLoadingProfile)

                    Button {
                        goBooking = true
                    } label: {
                        Label("My Bookings", systemImage: "checkmark.rectangle")
                            .font(.system(size: 19, weight: .semibold))
                            .foregroundStyle(.black)
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background {
                                RoundedRectangle(cornerRadius: 20)
                                    .stroke(Color.black, lineWidth: 2)
                            }
                    }
                    .padding(.horizontal, 30)
                    .padding(.top, 8)

                    Button {
                        showResetPassword = true
                    } label: {
                        Label("Reset Password", systemImage: "lock.rotation")
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundStyle(.black)
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background {
                                RoundedRectangle(cornerRadius: 18)
                                    .stroke(Color.black.opacity(0.6), lineWidth: 1)
                            }
                    }
                    .padding(.horizontal, 30)

                    Spacer()

                    VStack(spacing: 16) {
                        Button {
                            dismiss()
                        } label: {
                            Image(systemName: "arrow.right")
                                .font(.system(size: 22, weight: .semibold))
                                .foregroundStyle(.black)
                        }

                        Button(action: logout) {
                            Text("Log Out")
                                .font(.system(size: 18, weight: .semibold))
                                .foregroundStyle(.white)
                                .frame(maxWidth: .infinity)
                                .padding()
                                .background(Color.purple)
                                .clipShape(Capsule())
                        }
                        .padding(.horizontal, 50)

                        Button {
                            goToDeleteAccount = true
                        } label: {
                            Text("Delete Account")
                                .font(.system(size: 16, weight: .semibold))
                                .foregroundStyle(.red)
                                .frame(maxWidth: .infinity)
                                .padding()
                                .background {
                                    RoundedRectangle(cornerRadius: 18)
                                        .stroke(Color.red, lineWidth: 2)
                                }
                        }
                        .padding(.horizontal, 50)
                    }

                    Spacer().frame(height: 25)
                }
                .padding(.horizontal)
            }
            .navigationBarBackButtonHidden(true)
            .navigationDestination(isPresented: $goLogin) {
                LoginPage()
            }
            .navigationDestination(isPresented: $goBooking) {
                BookingSuccessPage()
            }
            .navigationDestination(isPresented: $goToDeleteAccount) {
                DeleteAccountPage()
            }
            .onAppear {
                loadSavedPhoto()
                fetchProfile()
            }
            .onChange(of: selectedItem) { _, newItem in
                guard let newItem else { return }

                Task {
                    do {
                        guard let data = try await newItem.loadTransferable(type: Data.self),
                              let image = UIImage(data: data) else {
                            await MainActor.run {
                                showMessage("Could not read the selected photo.")
                            }
                            return
                        }

                        guard let jpegData = image.jpegData(compressionQuality: 0.85) else {
                            await MainActor.run {
                                showMessage("Could not prepare the photo for upload.")
                            }
                            return
                        }

                        await MainActor.run {
                            profileImage = image
                        }

                        savePhotoLocally(jpegData)
                        uploadProfileImage(imageData: jpegData)
                    } catch {
                        await MainActor.run {
                            showMessage(
                                "Could not load photo: \(error.localizedDescription)"
                            )
                        }
                    }
                }
            }
            .alert("Message", isPresented: $showAlert) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(alertMessage)
            }
            .sheet(isPresented: $showResetPassword) {
                ResetPasswordView()
            }
        }
    }

    private var profileHeader: some View {
        VStack(spacing: 12) {
            ZStack(alignment: .bottomTrailing) {
                Group {
                    if let profileImage {
                        Image(uiImage: profileImage)
                            .resizable()
                            .scaledToFill()
                    } else {
                        Image(systemName: "person.crop.circle.fill")
                            .resizable()
                            .scaledToFill()
                            .foregroundStyle(.black.opacity(0.8))
                    }
                }
                .frame(width: 100, height: 100)
                .clipShape(Circle())

                PhotosPicker(selection: $selectedItem, matching: .images) {
                    Image(systemName: "camera.circle.fill")
                        .font(.system(size: 30))
                        .foregroundStyle(.black)
                        .background(Color.white.clipShape(Circle()))
                }
                .offset(x: 5, y: 5)
            }

            if isUploadingPhoto {
                ProgressView("Uploading photo…")
                    .font(.caption)
            }

            Text(profile?.username ?? (isLoadingProfile ? "Loading profile…" : "Profile"))
                .font(.system(size: 20, weight: .semibold))

            if let profile {
                Label(profile.email, systemImage: "envelope")
                    .font(.system(size: 15))
                    .foregroundStyle(.black.opacity(0.7))

                Label(profile.phone, systemImage: "phone")
                    .font(.system(size: 15))
                    .foregroundStyle(.black.opacity(0.7))
            }
        }
        .padding(.top, 35)
    }

    private var currentUserEmail: String {
        UserDefaults.standard.string(forKey: "userEmail")
            ?? UserDefaults.standard.string(forKey: "user_email")
            ?? ""
    }

    // MARK: - Local photo storage

    private var savedPhotoURL: URL? {
        guard !currentUserEmail.isEmpty,
              let supportDirectory = FileManager.default.urls(
                for: .applicationSupportDirectory,
                in: .userDomainMask
              ).first else {
            return nil
        }

        let safeEmail = Data(currentUserEmail.lowercased().utf8)
            .base64EncodedString()
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "+", with: "-")

        return supportDirectory
            .appendingPathComponent("ProfilePhotos", isDirectory: true)
            .appendingPathComponent("\(safeEmail).jpg")
    }

    private func savePhotoLocally(_ data: Data) {
        guard let fileURL = savedPhotoURL else { return }

        do {
            try FileManager.default.createDirectory(
                at: fileURL.deletingLastPathComponent(),
                withIntermediateDirectories: true
            )
            try data.write(to: fileURL, options: .atomic)
        } catch {
            DispatchQueue.main.async {
                showMessage("Could not save the photo on this device.")
            }
        }
    }

    private func loadSavedPhoto() {
        guard let fileURL = savedPhotoURL,
              let data = try? Data(contentsOf: fileURL),
              let image = UIImage(data: data) else {
            return
        }

        profileImage = image
    }

    // MARK: - Fetch profile

    private func fetchProfile() {
        let email = currentUserEmail.trimmingCharacters(
            in: .whitespacesAndNewlines
        )

        guard !email.isEmpty else {
            showMessage("Please log in again to view your profile.")
            return
        }

        var components = URLComponents(
            string: apiBaseURL + "getprofile.php"
        )
        components?.queryItems = [
            URLQueryItem(name: "email", value: email)
        ]

        guard let url = components?.url else {
            showMessage("The profile server URL is invalid.")
            return
        }

        isLoadingProfile = true

        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.timeoutInterval = 30
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isLoadingProfile = false

                if let error {
                    showMessage("Could not load profile: \(error.localizedDescription)")
                    return
                }

                guard let data else {
                    showMessage("The profile server returned no data.")
                    return
                }

                if let httpResponse = response as? HTTPURLResponse,
                   !(200...299).contains(httpResponse.statusCode) {
                    let serverMessage = Self.serverMessage(from: data)
                    showMessage(
                        serverMessage
                            ?? "Profile server returned HTTP \(httpResponse.statusCode)."
                    )
                    return
                }

                guard let decoded = try? JSONDecoder().decode(
                    ProfileResponse.self,
                    from: data
                ) else {
                    let responseText = String(data: data, encoding: .utf8) ?? ""
                    showMessage(
                        "Profile response was not expected JSON: \(String(responseText.prefix(250)))"
                    )
                    return
                }

                guard decoded.status, let user = decoded.data else {
                    showMessage(
                        decoded.message
                            ?? "The server could not load your profile."
                    )
                    return
                }

                profile = user
                UserDefaults.standard.set(user.username, forKey: "username")
                UserDefaults.standard.set(user.email, forKey: "userEmail")
                UserDefaults.standard.set(user.email, forKey: "user_email")

                if let imagePath = user.profile_image,
                   !imagePath.isEmpty {
                    loadServerImage(imagePath: imagePath)
                }
            }
        }
        .resume()
    }

    private func loadServerImage(imagePath: String) {
        let cleanPath = imagePath.hasPrefix("/")
            ? String(imagePath.dropFirst())
            : imagePath

        guard let url = URL(string: apiBaseURL + cleanPath) else { return }

        URLSession.shared.dataTask(with: url) { data, _, _ in
            guard let data, let image = UIImage(data: data) else { return }

            DispatchQueue.main.async {
                profileImage = image
                savePhotoLocally(data)
            }
        }
        .resume()
    }

    // MARK: - Upload profile photo

    private func uploadProfileImage(imageData: Data) {
        let email = currentUserEmail.trimmingCharacters(
            in: .whitespacesAndNewlines
        )

        guard !email.isEmpty else {
            showMessage(
                "Photo saved on this device. Log in to upload it to your account."
            )
            return
        }

        guard let url = URL(string: apiBaseURL + "updateprofile.php") else {
            showMessage("The photo upload URL is invalid.")
            return
        }

        isUploadingPhoto = true

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 30

        let boundary = UUID().uuidString
        request.setValue(
            "multipart/form-data; boundary=\(boundary)",
            forHTTPHeaderField: "Content-Type"
        )

        var body = Data()
        appendFormField(
            name: "email",
            value: email,
            boundary: boundary,
            to: &body
        )

        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append(
            "Content-Disposition: form-data; name=\"profile_image\"; filename=\"profile.jpg\"\r\n"
                .data(using: .utf8)!
        )
        body.append("Content-Type: image/jpeg\r\n\r\n".data(using: .utf8)!)
        body.append(imageData)
        body.append("\r\n".data(using: .utf8)!)
        body.append("--\(boundary)--\r\n".data(using: .utf8)!)

        request.httpBody = body

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isUploadingPhoto = false

                if let error {
                    showMessage(
                        "Photo saved on this device, but upload failed: \(error.localizedDescription)"
                    )
                    return
                }

                guard let data else {
                    showMessage("The photo server returned no response data.")
                    return
                }

                if let httpResponse = response as? HTTPURLResponse,
                   !(200...299).contains(httpResponse.statusCode) {
                    let serverMessage = Self.serverMessage(from: data)
                    let responseText = String(data: data, encoding: .utf8)?
                        .trimmingCharacters(in: .whitespacesAndNewlines)

                    showMessage(
                        serverMessage
                            ?? responseText.flatMap { $0.isEmpty ? nil : $0 }
                            ?? "Photo upload returned HTTP \(httpResponse.statusCode)."
                    )
                    return
                }

                guard let json = try? JSONSerialization.jsonObject(
                    with: data
                ) as? [String: Any],
                let status = json["status"] as? Bool else {
                    let responseText = String(data: data, encoding: .utf8) ?? ""
                    showMessage(
                        "The server response was invalid: \(String(responseText.prefix(250)))"
                    )
                    return
                }

                if status {
                    showMessage("Profile photo saved and uploaded.")
                    fetchProfile()
                } else {
                    showMessage(
                        json["message"] as? String ?? "Photo upload failed."
                    )
                }
            }
        }
        .resume()
    }

    private static func serverMessage(from data: Data) -> String? {
        guard let json = try? JSONSerialization.jsonObject(
            with: data
        ) as? [String: Any] else {
            return nil
        }

        return json["message"] as? String
    }

    private func appendFormField(
        name: String,
        value: String,
        boundary: String,
        to body: inout Data
    ) {
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append(
            "Content-Disposition: form-data; name=\"\(name)\"\r\n\r\n"
                .data(using: .utf8)!
        )
        body.append("\(value)\r\n".data(using: .utf8)!)
    }

    // MARK: - Logout

    private func logout() {
        clearLoginData()
        goLogin = true
    }

    private func clearLoginData() {
        UserDefaults.standard.removeObject(forKey: "user_id")
        UserDefaults.standard.removeObject(forKey: "userEmail")
        UserDefaults.standard.removeObject(forKey: "user_email")
        UserDefaults.standard.removeObject(forKey: "username")
    }

    private func showMessage(_ message: String) {
        alertMessage = message
        showAlert = true
    }
}

// MARK: - Models

struct ProfileResponse: Decodable {
    let status: Bool
    let data: UserProfile?
    let message: String?
}

struct UserProfile: Decodable {
    let username: String
    let email: String
    let phone: String
    let profile_image: String?
}

#Preview {
    ProfilePage()
}
