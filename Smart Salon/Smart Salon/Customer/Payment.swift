import SwiftUI
import UIKit
import Razorpay

// MARK: - Razorpay Coordinator

final class RazorpayCoordinator: NSObject, RazorpayPaymentCompletionProtocolWithData {
    private var razorpay: RazorpayCheckout?

    var onPaymentSuccess: ((String) -> Void)?
    var onPaymentError: ((String) -> Void)?

    override init() {
        super.init()

        razorpay = RazorpayCheckout.initWithKey(
            "rzp_test_HhsOEvvf2Mk23e",
            andDelegateWithData: self
        )
    }

    private func topViewController(
        base: UIViewController? = UIApplication.shared
            .connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow }?
            .rootViewController
    ) -> UIViewController? {
        if let navigationController = base as? UINavigationController {
            return topViewController(base: navigationController.visibleViewController)
        }

        if let tabController = base as? UITabBarController {
            return topViewController(base: tabController.selectedViewController)
        }

        if let presented = base?.presentedViewController {
            return topViewController(base: presented)
        }

        return base
    }

    func startPayment(amountInRupees: Int, email: String) {
        let options: [String: Any] = [
            "amount": amountInRupees * 100,
            "currency": "INR",
            "name": "Smart Salon",
            "description": "Salon Service Payment",
            "prefill": [
                "email": email
            ],
            "theme": [
                "color": "#000000"
            ]
        ]

        guard let viewController = topViewController() else {
            onPaymentError?("Could not open the payment screen")
            return
        }

        razorpay?.open(options, displayController: viewController)
    }

    func onPaymentSuccess(
        _ paymentId: String,
        andData response: [AnyHashable: Any]?
    ) {
        onPaymentSuccess?(paymentId)
    }

    func onPaymentError(
        _ code: Int32,
        description message: String,
        andData response: [AnyHashable: Any]?
    ) {
        onPaymentError?(message)
    }
}

// MARK: - Payment Options View

struct PaymentOptionsView: View {
    let appointment: AppointmentDraft

    @State private var selectedOption: String?
    @State private var goToAppointments = false
    @State private var showAlert = false
    @State private var alertMessage = ""
    @State private var isSavingBooking = false
    @State private var razorpayCoordinator = RazorpayCoordinator()

    @AppStorage("userEmail") private var userEmail = ""

    var body: some View {
        NavigationStack {
            ZStack {
                Color(red: 1.0, green: 0.55, blue: 0.75)
                    .ignoresSafeArea()

                VStack(spacing: 30) {
                    Text("Payment Options")
                        .font(.title3)
                        .fontWeight(.semibold)
                        .foregroundColor(.white)
                        .padding(.top, 40)

                    VStack(spacing: 20) {
                        paymentRow(
                            title: "UPI",
                            icon: "arrow.up.right.circle.fill",
                            option: "UPI"
                        )

                        paymentRow(
                            title: "Debit / Credit Card",
                            icon: "creditcard.fill",
                            option: "Debit / Credit Card"
                        )

                        paymentRow(
                            title: "Cash on Delivery",
                            icon: "banknote.fill",
                            option: "Cash on Delivery"
                        )
                    }
                    .padding(.horizontal, 25)

                    Spacer()

                    NavigationLink(
                        destination: BookingSuccessPage(),
                        isActive: $goToAppointments
                    ) {
                        EmptyView()
                    }
                    .hidden()

                    Button(action: handlePayment) {
                        HStack {
                            if isSavingBooking {
                                ProgressView()
                                    .tint(.white)
                            } else {
                                Text("Pay ₹\(appointment.amount)")
                                    .font(.headline)
                                    .foregroundColor(.white)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 15)
                        .background(Color.green)
                        .cornerRadius(25)
                    }
                    .disabled(isSavingBooking)
                    .padding(.horizontal, 25)
                    .padding(.bottom, 25)
                }
            }
            .alert("Payment / Booking Status", isPresented: $showAlert) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(alertMessage)
            }
        }
    }

    // MARK: - Payment Logic

    private func handlePayment() {
        guard let option = selectedOption else {
            showMessage("Please select a payment method")
            return
        }

        let email = userEmail.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !email.isEmpty else {
            showMessage("Your login email is missing. Log in again and retry.")
            return
        }

        if option == "Cash on Delivery" {
            postAppointmentToDB(paymentOption: option)
            return
        }

        razorpayCoordinator.onPaymentSuccess = { paymentId in
            print("Razorpay payment succeeded: \(paymentId)")

            DispatchQueue.main.async {
                postAppointmentToDB(paymentOption: option)
            }
        }

        razorpayCoordinator.onPaymentError = { error in
            DispatchQueue.main.async {
                showMessage("Payment failed: \(error)")
            }
        }

        razorpayCoordinator.startPayment(
            amountInRupees: appointment.amount,
            email: email
        )
    }

    // MARK: - Save Appointment

    private func postAppointmentToDB(paymentOption: String) {
        guard !isSavingBooking else { return }

        let email = userEmail.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !email.isEmpty else {
            showMessage("Your login email is missing. Log in again and retry.")
            return
        }

        guard let url = URL(
            string: "http://localhost/smartsalon_api/post_appointments.php"
        ) else {
            showMessage("The booking URL is invalid")
            return
        }

        let body: [String: Any] = [
            "user_email": email,
            "service": appointment.service,
            "appointment_date": appointment.appointmentDate,
            "appointment_time": appointment.appointmentTime,
            "hairstyle_image": appointment.hairstyleImage ?? "",
            "address": appointment.address,
            "payment_option": paymentOption
        ]

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue(
            "application/json",
            forHTTPHeaderField: "Content-Type"
        )
        request.setValue(
            "application/json",
            forHTTPHeaderField: "Accept"
        )
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)

        isSavingBooking = true

        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                isSavingBooking = false

                if let error = error {
                    showMessage(
                        "Could not save the booking: \(error.localizedDescription)"
                    )
                    return
                }

                guard let data = data else {
                    showMessage("The server returned no data")
                    return
                }

                let responseText = String(data: data, encoding: .utf8)
                    ?? "(empty response)"

                guard let result = try? JSONSerialization.jsonObject(
                    with: data
                ) as? [String: Any] else {
                    let statusCode = (response as? HTTPURLResponse)?.statusCode
                    let statusText = statusCode.map { "HTTP \($0). " } ?? ""

                    showMessage(
                        "\(statusText)Server did not return JSON: " +
                        String(responseText.prefix(300))
                    )
                    return
                }

                guard result["status"] as? Bool == true else {
                    showMessage(
                        result["message"] as? String
                            ?? "The appointment was not saved"
                    )
                    return
                }

                goToAppointments = true
            }
        }.resume()
    }

    // MARK: - Payment Option Row

    private func paymentRow(
        title: String,
        icon: String,
        option: String
    ) -> some View {
        Button {
            selectedOption = option
        } label: {
            HStack {
                Image(systemName: icon)
                    .font(.system(size: 24))
                    .frame(width: 40, height: 40)
                    .background(Color.white.opacity(0.7))
                    .clipShape(RoundedRectangle(cornerRadius: 12))

                Text(title)
                    .font(.headline)
                    .foregroundColor(.black)

                Spacer()

                Image(
                    systemName: selectedOption == option
                        ? "largecircle.fill.circle"
                        : "circle"
                )
                .foregroundColor(.green)
            }
            .padding()
            .background(
                RoundedRectangle(cornerRadius: 22)
                    .fill(Color.white.opacity(0.25))
            )
        }
    }

    private func showMessage(_ message: String) {
        alertMessage = message
        showAlert = true
    }
}

// MARK: - Appointment Draft Model

struct AppointmentDraft {
    let userEmail: String
    let service: String
    let appointmentDate: String
    let appointmentTime: String
    let hairstyleImage: String?
    let address: String
    let amount: Int
}
