import SwiftUI
import PhotosUI
import UIKit

private enum AdminAPI {
    static let baseURL = "http://localhost/smartsalon_api/"
}

// MARK: - BACKGROUND

struct PinkBackground<Content: View>: View {
    let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        LinearGradient(
            colors: [
                Color(red: 1.0, green: 0.80, blue: 0.90),
                Color(red: 0.98, green: 0.65, blue: 0.82),
                Color(red: 0.95, green: 0.45, blue: 0.70)
            ],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
        )
        .ignoresSafeArea()
        .overlay(content)
    }
}

// MARK: - MAIN TAB

struct AdminMainView: View {
    var body: some View {
        TabView {
            AdminDashboardView()
                .tabItem {
                    Label("Dashboard", systemImage: "rectangle.grid.2x2.fill")
                }

            AdminProfileView()
                .tabItem {
                    Label("Profile", systemImage: "person.crop.circle.fill")
                }
        }
    }
}

// MARK: - DASHBOARD

struct AdminDashboardView: View {
    @State private var bookings: [AdminBooking] = []
    @State private var isLoading = false
    @State private var errorMessage: String?

    private let columns = [
        GridItem(.flexible()),
        GridItem(.flexible()),
        GridItem(.flexible())
    ]

    var body: some View {
        NavigationStack {
            PinkBackground {
                ScrollView {
                    VStack(spacing: 20) {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("Admin Dashboard")
                                .font(.largeTitle)
                                .bold()

                            Text("All customer bookings")
                                .foregroundStyle(.white.opacity(0.85))
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)

                        LazyVGrid(columns: columns, spacing: 10) {
                            stat("Total", bookings.count, .blue)
                            stat(
                                "Completed",
                                bookings.filter {
                                    $0.status.lowercased() == "completed"
                                }.count,
                                .green
                            )
                            stat(
                                "Pending",
                                bookings.filter {
                                    $0.status.lowercased() != "completed"
                                }.count,
                                .orange
                            )
                        }

                        if isLoading && bookings.isEmpty {
                            ProgressView("Loading bookings…")
                                .padding()
                        } else if let errorMessage, bookings.isEmpty {
                            VStack(spacing: 12) {
                                Text(errorMessage)
                                    .foregroundStyle(.red)
                                    .multilineTextAlignment(.center)

                                Button("Try Again") {
                                    fetchBookings()
                                }
                                .buttonStyle(.borderedProminent)
                            }
                            .padding()
                        } else if bookings.isEmpty {
                            Text("No bookings found.")
                                .foregroundStyle(.white)
                                .padding()
                        } else {
                            ForEach(bookings.indices, id: \.self) { index in
                                NavigationLink {
                                    AdminBookingDetailsView(
                                        booking: $bookings[index],
                                        price: priceFor(
                                            service: bookings[index].service
                                        ),
                                        onUpdate: fetchBookings
                                    )
                                } label: {
                                    AdminBookingRow(
                                        booking: bookings[index],
                                        price: priceFor(
                                            service: bookings[index].service
                                        )
                                    )
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                    .padding()
                }
                .refreshable {
                    fetchBookings()
                }
            }
            .navigationTitle("Bookings")
            .navigationBarTitleDisplayMode(.inline)
            .onAppear {
                fetchBookings()
            }
        }
    }

    private func priceFor(service: String) -> Int {
        let prices: [String: Int] = [
            "Haircut": 300,
            "Beard Trim": 150,
            "Shave": 100,
            "Hair Coloring": 1200,
            "Coloring": 1200,
            "Hair Wash": 200,
            "Hair Spa": 800,
            "Head Massage": 400,
            "Facial": 600,
            "Manicure": 500,
            "Pedicure": 600,
            "Hair Styling": 350,
            "Bridal Makeup": 5000
        ]

        return prices[service] ?? 0
    }

    private func fetchBookings() {
        guard let url = URL(
            string: AdminAPI.baseURL + "get_appointments.php"
        ) else {
            errorMessage = "The bookings server URL is invalid."
            return
        }

        isLoading = true
        errorMessage = nil

        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.timeoutInterval = 30
        request.setValue("application/json", forHTTPHeaderField: "Accept")

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isLoading = false

                if let error {
                    errorMessage = "Could not load bookings: \(error.localizedDescription)"
                    return
                }

                if let httpResponse = response as? HTTPURLResponse,
                   !(200...299).contains(httpResponse.statusCode) {
                    errorMessage = "Booking server returned HTTP \(httpResponse.statusCode)."
                    return
                }

                guard let data else {
                    errorMessage = "The server returned no data."
                    return
                }

                do {
                    let decoded = try JSONDecoder().decode(
                        AdminBookingResponse.self,
                        from: data
                    )

                    guard decoded.status else {
                        errorMessage = decoded.message ?? "Could not load bookings."
                        return
                    }

                    bookings = decoded.appointments
                } catch {
                    let responseText = String(data: data, encoding: .utf8) ?? ""
                    errorMessage =
                        "Could not read the bookings response. \(String(responseText.prefix(250)))"
                }
            }
        }.resume()
    }

    private func stat(
        _ title: String,
        _ value: Int,
        _ color: Color
    ) -> some View {
        VStack(spacing: 4) {
            Text("\(value)")
                .font(.title2)
                .bold()
                .foregroundStyle(color)

            Text(title)
                .font(.caption)
                .foregroundStyle(.gray)
        }
        .frame(maxWidth: .infinity, minHeight: 72)
        .background(.white)
        .clipShape(RoundedRectangle(cornerRadius: 14))
    }
}

// MARK: - BOOKING ROW

struct AdminBookingRow: View {
    let booking: AdminBooking
    let price: Int

    var body: some View {
        HStack(spacing: 12) {
            AsyncImage(url: booking.hairstyleImageURL) { image in
                image
                    .resizable()
                    .scaledToFill()
            } placeholder: {
                Image(systemName: "calendar")
                    .font(.title2)
                    .foregroundStyle(.gray)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(Color.gray.opacity(0.15))
            }
            .frame(width: 56, height: 56)
            .clipShape(RoundedRectangle(cornerRadius: 10))

            VStack(alignment: .leading, spacing: 5) {
                Text(booking.customerName)
                    .font(.headline)
                    .foregroundStyle(.black)

                Text(booking.service)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)

                Text("\(booking.appointment_date) • \(booking.appointment_time)")
                    .font(.caption)
                    .foregroundStyle(.secondary)

                Text("₹\(price)")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.black)
            }

            Spacer(minLength: 4)

            Text(booking.status)
                .font(.caption)
                .foregroundStyle(.black)
                .padding(8)
                .background(
                    booking.status.lowercased() == "completed"
                        ? Color.green.opacity(0.25)
                        : Color.orange.opacity(0.25)
                )
                .clipShape(RoundedRectangle(cornerRadius: 10))
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.white)
        .clipShape(RoundedRectangle(cornerRadius: 16))
    }
}

// MARK: - BOOKING DETAILS

struct AdminBookingDetailsView: View {
    @Binding var booking: AdminBooking
    let price: Int
    let onUpdate: () -> Void

    @Environment(\.dismiss) private var dismiss

    @State private var isUpdating = false
    @State private var errorMessage: String?

    var body: some View {
        PinkBackground {
            ScrollView {
                VStack(spacing: 14) {
                    if let imageURL = booking.hairstyleImageURL {
                        AsyncImage(url: imageURL) { image in
                            image
                                .resizable()
                                .scaledToFit()
                        } placeholder: {
                            Image(systemName: "photo")
                                .font(.largeTitle)
                                .foregroundStyle(.gray)
                                .frame(maxWidth: .infinity)
                                .frame(height: 180)
                                .background(.white.opacity(0.7))
                        }
                        .frame(maxHeight: 240)
                        .clipShape(RoundedRectangle(cornerRadius: 18))
                    }

                    info("Customer", booking.customerName)
                    info("Customer email", booking.user_email)
                    info("Service", booking.service)
                    info("Price", "₹\(price)")
                    info("Date", booking.appointment_date)
                    info("Time", booking.appointment_time)
                    info("Address", booking.address ?? "Not provided")
                    info("Payment", booking.payment_option ?? "Not provided")
                    info("Status", booking.status)

                    if booking.status.lowercased() != "completed" {
                        Button(action: updateStatus) {
                            HStack {
                                if isUpdating {
                                    ProgressView().tint(.white)
                                } else {
                                    Text("Mark as Completed")
                                        .bold()
                                }
                            }
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(.green)
                            .foregroundStyle(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                        }
                        .disabled(isUpdating)
                    }

                    if let errorMessage {
                        Text(errorMessage)
                            .font(.caption)
                            .foregroundStyle(.red)
                            .multilineTextAlignment(.center)
                    }
                }
                .padding()
            }
        }
        .navigationTitle("Booking Details")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func updateStatus() {
        guard let url = URL(
            string: AdminAPI.baseURL + "update_appointment_status.php"
        ) else {
            errorMessage = "The status update URL is invalid."
            return
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.timeoutInterval = 30
        request.setValue(
            "application/x-www-form-urlencoded; charset=utf-8",
            forHTTPHeaderField: "Content-Type"
        )

        var components = URLComponents()
        components.queryItems = [
            URLQueryItem(name: "id", value: booking.id),
            URLQueryItem(name: "status", value: "Completed")
        ]
        request.httpBody = components.percentEncodedQuery?.data(using: .utf8)

        isUpdating = true
        errorMessage = nil

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isUpdating = false

                if let error {
                    errorMessage = "Could not update booking: \(error.localizedDescription)"
                    return
                }

                if let httpResponse = response as? HTTPURLResponse,
                   !(200...299).contains(httpResponse.statusCode) {
                    errorMessage = "Status server returned HTTP \(httpResponse.statusCode)."
                    return
                }

                guard let data,
                      let result = try? JSONDecoder().decode(
                        StatusUpdateResponse.self,
                        from: data
                      ) else {
                    errorMessage = "The status server returned an invalid response."
                    return
                }

                guard result.status else {
                    errorMessage = result.message
                    return
                }

                booking.status = "Completed"
                onUpdate()
                dismiss()
            }
        }.resume()
    }

    private func info(_ label: String, _ value: String) -> some View {
        HStack(alignment: .top) {
            Text(label)
                .foregroundStyle(.secondary)

            Spacer()

            Text(value)
                .bold()
                .multilineTextAlignment(.trailing)
        }
        .padding()
        .frame(maxWidth: .infinity)
        .background(.white)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}

// MARK: - STATUS RESPONSE

struct StatusUpdateResponse: Decodable {
    let status: Bool
    let message: String
}

// MARK: - ADMIN PROFILE

struct AdminProfileView: View {
    @State private var selectedItem: PhotosPickerItem?
    @State private var profileUIImage: UIImage?
    @State private var goToLogin = false
    @State private var showLogoutConfirmation = false

    private let adminEmail = "psuriya0330@gmail.com"

    var body: some View {
        NavigationStack {
            PinkBackground {
                ScrollView(showsIndicators: false) {
                    VStack(spacing: 24) {
                        pageHeader
                        profileCard
                        accountCard
                        logoutButton
                    }
                    .padding(.horizontal, 20)
                    .padding(.top, 28)
                    .padding(.bottom, 36)
                }
            }
            .navigationTitle("Admin Profile")
            .navigationBarTitleDisplayMode(.inline)
            .navigationDestination(isPresented: $goToLogin) {
                LoginPage()
            }
            .confirmationDialog(
                "Log out of Smart Salon?",
                isPresented: $showLogoutConfirmation,
                titleVisibility: .visible
            ) {
                Button("Log Out", role: .destructive) {
                    logout()
                }

                Button("Cancel", role: .cancel) {}
            } message: {
                Text("You will need to log in again to access the admin account.")
            }
        }
        .onAppear(perform: fetchProfile)
        .onChange(of: selectedItem) { _, item in
            uploadImage(item)
        }
    }

    private var pageHeader: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 8) {
                Image(systemName: "sparkles")
                Text("SMART SALON")
                    .tracking(1.5)
            }
            .font(.caption.weight(.bold))
            .foregroundStyle(.black.opacity(0.65))

            Text("Admin Profile")
                .font(.largeTitle.weight(.bold))
                .foregroundStyle(.black)

            Text("Manage your administrator account.")
                .font(.subheadline)
                .foregroundStyle(.black.opacity(0.7))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var profileCard: some View {
        VStack(spacing: 16) {
            ZStack(alignment: .bottomTrailing) {
                Group {
                    if let profileUIImage {
                        Image(uiImage: profileUIImage)
                            .resizable()
                            .scaledToFill()
                    } else {
                        ZStack {
                            Circle()
                                .fill(
                                    LinearGradient(
                                        colors: [
                                            Color.pink.opacity(0.25),
                                            Color.purple.opacity(0.18)
                                        ],
                                        startPoint: .topLeading,
                                        endPoint: .bottomTrailing
                                    )
                                )

                            Image(systemName: "person.fill")
                                .font(.system(size: 52))
                                .foregroundStyle(.white)
                        }
                    }
                }
                .frame(width: 124, height: 124)
                .clipShape(Circle())
                .overlay {
                    Circle()
                        .stroke(.white, lineWidth: 5)
                }
                .shadow(color: .black.opacity(0.12), radius: 12, y: 6)

                PhotosPicker(selection: $selectedItem, matching: .images) {
                    Image(systemName: "camera.fill")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(.white)
                        .frame(width: 40, height: 40)
                        .background(.black)
                        .clipShape(Circle())
                        .overlay {
                            Circle().stroke(.white, lineWidth: 3)
                        }
                }
                .accessibilityLabel("Change admin profile photo")
                .offset(x: 3, y: 3)
            }
            .padding(.top, 8)

            VStack(spacing: 7) {
                Text("Administrator")
                    .font(.title2.weight(.bold))
                    .foregroundStyle(.black)

                HStack(spacing: 6) {
                    Image(systemName: "checkmark.shield.fill")
                    Text("Admin account")
                }
                .font(.caption.weight(.semibold))
                .foregroundStyle(.purple)
                .padding(.horizontal, 12)
                .padding(.vertical, 7)
                .background(.purple.opacity(0.1))
                .clipShape(Capsule())
            }

            Text(adminEmail)
                .font(.subheadline)
                .foregroundStyle(.black.opacity(0.65))
                .textSelection(.enabled)

            Text("Tap the camera button to update your profile photo.")
                .font(.caption)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(22)
        .background(.white.opacity(0.92))
        .clipShape(RoundedRectangle(cornerRadius: 28))
        .shadow(color: .black.opacity(0.08), radius: 14, y: 7)
    }

    private var accountCard: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("ACCOUNT")
                .font(.caption.weight(.bold))
                .tracking(1.2)
                .foregroundStyle(.secondary)
                .padding(.bottom, 12)

            accountRow(
                icon: "person.badge.key.fill",
                title: "Account type",
                value: "Administrator",
                tint: .purple
            )

            Divider()
                .padding(.leading, 48)

            accountRow(
                icon: "checkmark.circle.fill",
                title: "Account status",
                value: "Active",
                tint: .green
            )
        }
        .padding(18)
        .background(.white.opacity(0.92))
        .clipShape(RoundedRectangle(cornerRadius: 22))
        .shadow(color: .black.opacity(0.06), radius: 10, y: 5)
    }

    private func accountRow(
        icon: String,
        title: String,
        value: String,
        tint: Color
    ) -> some View {
        HStack(spacing: 12) {
            Image(systemName: icon)
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(tint)
                .frame(width: 36, height: 36)
                .background(tint.opacity(0.12))
                .clipShape(RoundedRectangle(cornerRadius: 11))

            Text(title)
                .font(.subheadline)
                .foregroundStyle(.black.opacity(0.7))

            Spacer()

            Text(value)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.black)
        }
        .padding(.vertical, 10)
    }

    private var logoutButton: some View {
        Button {
            showLogoutConfirmation = true
        } label: {
            HStack(spacing: 10) {
                Image(systemName: "rectangle.portrait.and.arrow.right")
                Text("Log Out")
            }
            .font(.headline)
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 16)
            .background(Color.black)
            .clipShape(Capsule())
        }
        .padding(.top, 2)
    }

    private func logout() {
        UserDefaults.standard.removeObject(forKey: "adminEmail")
        UserDefaults.standard.removeObject(forKey: "user_id")
        UserDefaults.standard.removeObject(forKey: "userEmail")
        UserDefaults.standard.removeObject(forKey: "user_email")
        goToLogin = true
    }

    private func fetchProfile() {
        var components = URLComponents(
            string: AdminAPI.baseURL + "get_admin_profile.php"
        )
        components?.queryItems = [
            URLQueryItem(name: "email", value: adminEmail)
        ]

        guard let url = components?.url else { return }

        URLSession.shared.dataTask(with: url) { data, _, _ in
            guard let data,
                  let decoded = try? JSONDecoder().decode(
                    AdminProfileResponse.self,
                    from: data
                  ),
                  let path = decoded.profile.profile_image,
                  !path.isEmpty else {
                return
            }

            let cleanPath = path.hasPrefix("/")
                ? String(path.dropFirst())
                : path

            guard let imageURL = URL(
                string: AdminAPI.baseURL + cleanPath
            ) else {
                return
            }

            URLSession.shared.dataTask(with: imageURL) { data, _, _ in
                guard let data, let image = UIImage(data: data) else { return }

                DispatchQueue.main.async {
                    profileUIImage = image
                }
            }
            .resume()
        }
        .resume()
    }

    private func uploadImage(_ item: PhotosPickerItem?) {
        guard let item else { return }

        Task {
            guard let data = try? await item.loadTransferable(type: Data.self),
                  let image = UIImage(data: data),
                  let jpegData = image.jpegData(compressionQuality: 0.85),
                  let url = URL(
                    string: AdminAPI.baseURL + "update_admin_profile_image.php"
                  ) else {
                return
            }

            await MainActor.run {
                profileUIImage = image
            }

            var request = URLRequest(url: url)
            request.httpMethod = "POST"
            request.timeoutInterval = 30

            let boundary = UUID().uuidString
            request.setValue(
                "multipart/form-data; boundary=\(boundary)",
                forHTTPHeaderField: "Content-Type"
            )

            var body = Data()
            body.append("--\(boundary)\r\n".data(using: .utf8)!)
            body.append(
                "Content-Disposition: form-data; name=\"email\"\r\n\r\n"
                    .data(using: .utf8)!
            )
            body.append("\(adminEmail)\r\n".data(using: .utf8)!)

            body.append("--\(boundary)\r\n".data(using: .utf8)!)
            body.append(
                "Content-Disposition: form-data; name=\"profile_image\"; filename=\"admin.jpg\"\r\n"
                    .data(using: .utf8)!
            )
            body.append("Content-Type: image/jpeg\r\n\r\n".data(using: .utf8)!)
            body.append(jpegData)
            body.append("\r\n--\(boundary)--\r\n".data(using: .utf8)!)

            request.httpBody = body

            URLSession.shared.dataTask(with: request) { _, _, _ in
                fetchProfile()
            }
            .resume()
        }
    }
}

// MARK: - BOOKING MODELS

struct AdminBookingResponse: Decodable {
    let status: Bool
    let appointments: [AdminBooking]
    let message: String?
}

struct AdminBooking: Identifiable, Decodable {
    let id: String
    let user_email: String
    let customerName: String
    let service: String
    let appointment_date: String
    let appointment_time: String
    let payment_option: String?
    var status: String
    let hairstyle_image: String?
    let address: String?

    var hairstyleImageURL: URL? {
        guard let hairstyle_image, !hairstyle_image.isEmpty else {
            return nil
        }

        let cleanPath = hairstyle_image.hasPrefix("/")
            ? String(hairstyle_image.dropFirst())
            : hairstyle_image

        return URL(string: AdminAPI.baseURL + cleanPath)
    }

    enum CodingKeys: String, CodingKey {
        case id
        case user_email
        case service
        case status
        case hairstyle_image
        case appointment_date
        case appointment_time
        case payment_option
        case address
        case customerName = "customer_name"
    }
}

// MARK: - ADMIN PROFILE MODELS

struct AdminProfileResponse: Decodable {
    let status: Bool
    let profile: AdminProfile
}

struct AdminProfile: Decodable {
    let email: String
    let profile_image: String?
}
