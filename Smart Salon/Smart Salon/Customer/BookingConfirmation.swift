import SwiftUI

struct BookingSuccessPage: View {
    // 0 = Upcoming, 1 = Completed, 2 = Cancelled
    @Environment(\.dismiss) private var dismiss

    @State private var selectedTab = 0
    @State private var goToMySalon = false
    @State private var bookings: [CustomerBooking] = []
    @State private var isLoading = false
    @State private var isCancelling = false
    @State private var errorMessage = ""

    @AppStorage("userEmail") private var userEmail = ""

    private var upcomingCount: Int {
        bookings.filter { $0.status.lowercased() == "upcoming" }.count
    }

    private var completedCount: Int {
        bookings.filter { $0.status.lowercased() == "completed" }.count
    }

    private var cancelledCount: Int {
        bookings.filter { $0.status.lowercased() == "cancelled" }.count
    }

    private var visibleBookings: [CustomerBooking] {
        switch selectedTab {
        case 0:
            return bookings.filter { $0.status.lowercased() == "upcoming" }
        case 1:
            return bookings.filter { $0.status.lowercased() == "completed" }
        default:
            return bookings.filter { $0.status.lowercased() == "cancelled" }
        }
    }

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [
                    Color(red: 1.0, green: 0.78, blue: 0.89),
                    Color(red: 0.98, green: 0.58, blue: 0.76),
                    Color(red: 0.92, green: 0.40, blue: 0.66)
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            VStack(spacing: 0) {
                header

                statusTabs
                    .padding(.top, 18)

                if isLoading && bookings.isEmpty {
                    loadingView
                } else if !errorMessage.isEmpty && bookings.isEmpty {
                    errorView
                } else {
                    bookingsList
                }
            }
            .padding(.top, 8)

            NavigationLink(
                destination: MySalonView(),
                isActive: $goToMySalon
            ) {
                EmptyView()
            }
            .hidden()
        }
        .navigationBarBackButtonHidden(true)
        .onAppear {
            fetchAppointments()
        }
    }

    private var header: some View {
        HStack(spacing: 12) {
            Button {
                dismiss()
            } label: {
                Image(systemName: "chevron.left")
                    .font(.system(size: 17, weight: .bold))
                    .foregroundStyle(.black)
                    .frame(width: 42, height: 42)
                    .background(.white.opacity(0.75))
                    .clipShape(Circle())
            }
            .accessibilityLabel("Go back")

            VStack(alignment: .leading, spacing: 5) {
                Text("YOUR SALON VISITS")
                    .font(.caption.weight(.bold))
                    .tracking(1.5)
                    .foregroundStyle(.black.opacity(0.65))

                Text("My Appointments")
                    .font(.largeTitle.weight(.bold))
                    .foregroundStyle(.black)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
            }

            Spacer(minLength: 4)

            Image(systemName: "calendar.badge.clock")
                .font(.title2.weight(.semibold))
                .foregroundStyle(.white)
                .frame(width: 48, height: 48)
                .background(.black)
                .clipShape(RoundedRectangle(cornerRadius: 16))
        }
        .padding(.horizontal, 20)
        .overlay(alignment: .bottomLeading) {
            HStack(spacing: 8) {
                Image(systemName: "sparkles")
                Text("\(bookings.count) appointment\(bookings.count == 1 ? "" : "s") in your history")
            }
            .font(.subheadline.weight(.medium))
            .foregroundStyle(.black.opacity(0.7))
            .offset(y: 28)
        }
        .padding(.bottom, 28)
    }

    private var statusTabs: some View {
        HStack(spacing: 8) {
            tabButton(title: "Upcoming", count: upcomingCount, index: 0)
            tabButton(title: "Completed", count: completedCount, index: 1)
            tabButton(title: "Cancelled", count: cancelledCount, index: 2)
        }
        .padding(6)
        .background(.white.opacity(0.55))
        .clipShape(Capsule())
        .padding(.horizontal, 16)
    }

    private var bookingsList: some View {
        ScrollView(showsIndicators: false) {
            LazyVStack(spacing: 14) {
                if !errorMessage.isEmpty {
                    HStack(spacing: 8) {
                        Image(systemName: "exclamationmark.circle.fill")
                        Text(errorMessage)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    .font(.footnote)
                    .foregroundStyle(.red)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(14)
                    .background(.white.opacity(0.85))
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }

                if visibleBookings.isEmpty {
                    emptyState
                        .padding(.top, 45)
                } else {
                    ForEach(visibleBookings) { booking in
                        bookingCard(booking)
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 18)
            .padding(.bottom, 28)
        }
        .refreshable {
            fetchAppointments()
        }
    }

    private var loadingView: some View {
        VStack(spacing: 12) {
            ProgressView()
                .tint(.black)
                .scaleEffect(1.2)

            Text("Loading your appointments…")
                .font(.subheadline)
                .foregroundStyle(.black.opacity(0.7))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var errorView: some View {
        VStack(spacing: 16) {
            Image(systemName: "wifi.exclamationmark")
                .font(.system(size: 42))
                .foregroundStyle(.black)

            Text("Couldn’t load appointments")
                .font(.headline)

            Text(errorMessage)
                .font(.subheadline)
                .foregroundStyle(.black.opacity(0.7))
                .multilineTextAlignment(.center)

            Button {
                fetchAppointments()
            } label: {
                Label("Try Again", systemImage: "arrow.clockwise")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 22)
                    .padding(.vertical, 12)
                    .background(.black)
                    .clipShape(Capsule())
            }
        }
        .padding(24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var emptyState: some View {
        VStack(spacing: 12) {
            Image(systemName: emptyStateIcon)
                .font(.system(size: 42))
                .foregroundStyle(.black.opacity(0.8))

            Text(emptyStateTitle)
                .font(.headline)
                .foregroundStyle(.black)

            Text(emptyStateMessage)
                .font(.subheadline)
                .foregroundStyle(.black.opacity(0.65))
                .multilineTextAlignment(.center)

            if selectedTab != 0 {
                Button {
                    selectedTab = 0
                } label: {
                    Text("View upcoming appointments")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 18)
                        .padding(.vertical, 11)
                        .background(.black)
                        .clipShape(Capsule())
                }
                .padding(.top, 6)
            } else {
                Button {
                    goToMySalon = true
                } label: {
                    Text("Explore salon services")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 18)
                        .padding(.vertical, 11)
                        .background(.black)
                        .clipShape(Capsule())
                }
                .padding(.top, 6)
            }
        }
        .padding(24)
        .frame(maxWidth: .infinity)
        .background(.white.opacity(0.65))
        .clipShape(RoundedRectangle(cornerRadius: 24))
    }

    private var emptyStateIcon: String {
        switch selectedTab {
        case 0: return "calendar"
        case 1: return "checkmark.seal"
        default: return "calendar.badge.minus"
        }
    }

    private var emptyStateTitle: String {
        switch selectedTab {
        case 0: return "Nothing booked yet"
        case 1: return "No completed visits yet"
        default: return "No cancelled appointments"
        }
    }

    private var emptyStateMessage: String {
        switch selectedTab {
        case 0: return "Your upcoming salon appointments will appear here."
        case 1: return "Completed appointments will appear here."
        default: return "Appointments you cancel will appear here."
        }
    }

    private func tabButton(
        title: String,
        count: Int,
        index: Int
    ) -> some View {
        Button {
            selectedTab = index
        } label: {
            VStack(spacing: 3) {
                Text(title)
                    .font(.caption.weight(.semibold))
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)

                Text("\(count)")
                    .font(.caption2.weight(.bold))
            }
            .foregroundStyle(
                selectedTab == index ? .white : .black.opacity(0.75)
            )
            .frame(maxWidth: .infinity)
            .padding(.vertical, 9)
            .background {
                if selectedTab == index {
                    Capsule().fill(.black)
                }
            }
        }
        .buttonStyle(.plain)
    }

    private func bookingCard(_ booking: CustomerBooking) -> some View {
        let normalizedStatus = booking.status.lowercased()
        let statusColor = colorForStatus(normalizedStatus)

        return VStack(alignment: .leading, spacing: 15) {
            HStack {
                Label("SALON APPOINTMENT", systemImage: "scissors")
                    .font(.caption.weight(.bold))
                    .tracking(0.8)
                    .foregroundStyle(.black.opacity(0.55))

                Spacer()

                Text(booking.status.capitalized)
                    .font(.caption.weight(.bold))
                    .foregroundStyle(statusColor)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 7)
                    .background(statusColor.opacity(0.12))
                    .clipShape(Capsule())
            }

            Text(booking.service)
                .font(.title3.weight(.bold))
                .foregroundStyle(.black)

            HStack(spacing: 14) {
                Label(booking.appointment_date, systemImage: "calendar")
                Label(booking.appointment_time, systemImage: "clock")
            }
            .font(.caption)
            .foregroundStyle(.black.opacity(0.68))
            .lineLimit(1)
            .minimumScaleFactor(0.8)

            if normalizedStatus == "upcoming" {
                Button {
                    cancelBooking(booking)
                } label: {
                    HStack {
                        if isCancelling {
                            ProgressView().tint(.white)
                        } else {
                            Image(systemName: "xmark.circle")
                            Text("Cancel appointment")
                        }
                    }
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
                .disabled(isCancelling)
            } else if normalizedStatus == "completed" {
                Button {
                    goToMySalon = true
                } label: {
                    Label(
                        "Book this service again",
                        systemImage: "arrow.clockwise"
                    )
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(.black)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
            }
        }
        .padding(18)
        .background(.white.opacity(0.95))
        .clipShape(RoundedRectangle(cornerRadius: 22))
        .shadow(color: .black.opacity(0.08), radius: 12, x: 0, y: 6)
    }

    private func colorForStatus(_ status: String) -> Color {
        switch status {
        case "upcoming": return .orange
        case "completed": return .green
        case "cancelled": return .red
        default: return .gray
        }
    }

    // MARK: - Fetch Appointments

    private func fetchAppointments() {
        let email = userEmail.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !email.isEmpty else {
            errorMessage = "Your login email is missing. Log in again."
            return
        }

        var components = URLComponents(
            string: "http://localhost/smartsalon_api/customer_appointment.php"
        )
        components?.queryItems = [
            URLQueryItem(name: "email", value: email)
        ]

        guard let url = components?.url else {
            errorMessage = "Could not create the appointments URL."
            return
        }

        isLoading = true
        errorMessage = ""

        URLSession.shared.dataTask(with: url) { data, _, error in
            DispatchQueue.main.async {
                isLoading = false

                if let error {
                    errorMessage =
                        "Could not load appointments: \(error.localizedDescription)"
                    return
                }

                guard let data else {
                    errorMessage = "The server returned no data."
                    return
                }

                do {
                    let response = try JSONDecoder().decode(
                        AppointmentsResponse.self,
                        from: data
                    )

                    guard response.status else {
                        errorMessage = "The server could not load appointments."
                        return
                    }

                    bookings = response.appointments
                    errorMessage = ""
                } catch {
                    let text = String(data: data, encoding: .utf8) ?? "(empty response)"
                    errorMessage =
                        "Could not read server response: \(String(text.prefix(300)))"
                }
            }
        }
        .resume()
    }

    // MARK: - Cancel Appointment

    private func cancelBooking(_ booking: CustomerBooking) {
        let email = userEmail.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !email.isEmpty else {
            errorMessage = "Your login email is missing. Log in again."
            return
        }

        guard let url = URL(
            string: "http://localhost/smartsalon_api/cancel_appointment.php"
        ) else {
            errorMessage = "The cancel URL is invalid."
            return
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue(
            "application/x-www-form-urlencoded",
            forHTTPHeaderField: "Content-Type"
        )

        var form = URLComponents()
        form.queryItems = [
            URLQueryItem(name: "email", value: email),
            URLQueryItem(name: "service", value: booking.service),
            URLQueryItem(
                name: "appointment_date",
                value: booking.appointment_date
            ),
            URLQueryItem(
                name: "appointment_time",
                value: booking.appointment_time
            )
        ]
        request.httpBody = form.percentEncodedQuery?.data(using: .utf8)

        isCancelling = true

        URLSession.shared.dataTask(with: request) { data, _, error in
            DispatchQueue.main.async {
                isCancelling = false

                if let error {
                    errorMessage =
                        "Could not cancel appointment: \(error.localizedDescription)"
                    return
                }

                guard let data,
                      let result = try? JSONSerialization.jsonObject(
                          with: data
                      ) as? [String: Any] else {
                    errorMessage = "The server returned an unreadable response."
                    return
                }

                guard result["status"] as? Bool == true else {
                    errorMessage = result["message"] as? String
                        ?? "Could not cancel appointment."
                    return
                }

                selectedTab = 2
                fetchAppointments()
            }
        }
        .resume()
    }
}

// MARK: - API Response Models

private struct AppointmentsResponse: Decodable {
    let status: Bool
    let appointments: [CustomerBooking]
}

private struct CustomerBooking: Identifiable, Decodable {
    let service: String
    let appointment_date: String
    let appointment_time: String
    let status: String

    var id: String {
        "\(service)-\(appointment_date)-\(appointment_time)"
    }
}

#Preview {
    NavigationStack {
        BookingSuccessPage()
    }
}
