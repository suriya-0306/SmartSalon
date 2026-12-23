import SwiftUI

struct BookingCheckoutView: View {
    // Data received from TimeBookingView
    let appointment: AppointmentDraft

    @State private var goToPayment = false

    // Keep the existing discount, capped so the total cannot go below zero.
    private var discount: Int {
        min(30, max(0, appointment.amount))
    }

    private var totalAmount: Int {
        max(0, appointment.amount - discount)
    }

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [
                    Color(red: 1.0, green: 0.78, blue: 0.88),
                    Color(red: 0.98, green: 0.58, blue: 0.76),
                    Color(red: 0.88, green: 0.35, blue: 0.62)
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            ScrollView(showsIndicators: false) {
                VStack(alignment: .leading, spacing: 22) {
                    header

                    bookingCard

                    priceCard

                    paymentInfo

                    Button {
                        goToPayment = true
                    } label: {
                        HStack(spacing: 10) {
                            Text("Continue to Payment")
                                .font(.headline)

                            Image(systemName: "arrow.right")
                                .font(.headline)
                        }
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 17)
                        .background(Color.black)
                        .clipShape(Capsule())
                    }
                    .accessibilityHint("Continue to choose a payment method")

                    Text("You can review your payment method on the next screen.")
                        .font(.footnote)
                        .foregroundStyle(.black.opacity(0.7))
                        .frame(maxWidth: .infinity)
                        .multilineTextAlignment(.center)
                }
                .padding(.horizontal, 20)
                .padding(.top, 24)
                .padding(.bottom, 32)
            }
        }
        .navigationTitle("Checkout")
        .navigationBarTitleDisplayMode(.inline)
        .navigationDestination(isPresented: $goToPayment) {
            PaymentOptionsView(
                appointment: AppointmentDraft(
                    userEmail: appointment.userEmail,
                    service: appointment.service,
                    appointmentDate: appointment.appointmentDate,
                    appointmentTime: appointment.appointmentTime,
                    hairstyleImage: appointment.hairstyleImage,
                    address: appointment.address,
                    amount: totalAmount
                )
            )
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Image(systemName: "sparkles")
                    .foregroundStyle(.white)
                    .padding(10)
                    .background(.black.opacity(0.15))
                    .clipShape(Circle())

                Text("Almost ready")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.black.opacity(0.7))
            }

            Text("Review your booking")
                .font(.largeTitle.weight(.bold))
                .foregroundStyle(.black)

            Text("Check the service, appointment time, and total before continuing.")
                .font(.subheadline)
                .foregroundStyle(.black.opacity(0.7))
        }
    }

    private var bookingCard: some View {
        VStack(alignment: .leading, spacing: 18) {
            HStack(spacing: 12) {
                Image(systemName: "scissors")
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(.white)
                    .frame(width: 48, height: 48)
                    .background(Color.black)
                    .clipShape(RoundedRectangle(cornerRadius: 15))

                VStack(alignment: .leading, spacing: 4) {
                    Text("YOUR SERVICE")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(.secondary)

                    Text(appointment.service)
                        .font(.title3.weight(.bold))
                        .foregroundStyle(.primary)
                }

                Spacer()

                Image(systemName: "checkmark.seal.fill")
                    .font(.title2)
                    .foregroundStyle(.green)
                    .accessibilityLabel("Booking details confirmed")
            }

            Divider()

            HStack(alignment: .top, spacing: 12) {
                detailItem(
                    icon: "calendar",
                    title: "Date",
                    value: appointment.appointmentDate
                )

                Spacer(minLength: 8)

                detailItem(
                    icon: "clock",
                    title: "Time",
                    value: appointment.appointmentTime
                )
            }

            Divider()

            VStack(alignment: .leading, spacing: 7) {
                Label("Appointment address", systemImage: "mappin.and.ellipse")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)

                Text(appointment.address)
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(.primary)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(18)
        .background(.white.opacity(0.95))
        .clipShape(RoundedRectangle(cornerRadius: 24))
        .shadow(color: .black.opacity(0.08), radius: 14, x: 0, y: 7)
    }

    private var priceCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("Price details")
                    .font(.headline)

                Spacer()

                Image(systemName: "receipt")
                    .foregroundStyle(.secondary)
            }

            Divider()

            priceRow(title: "Service amount", amount: appointment.amount)

            HStack {
                Text("Smart Salon discount")
                    .foregroundStyle(.secondary)

                Spacer()

                Text(discount == 0 ? "₹0" : "−₹\(discount)")
                    .fontWeight(.semibold)
                    .foregroundStyle(.green)
            }
            .font(.subheadline)

            Divider()

            HStack {
                Text("Total to pay")
                    .font(.headline.weight(.bold))

                Spacer()

                Text("₹\(totalAmount)")
                    .font(.title2.weight(.bold))
                    .foregroundStyle(.black)
            }

            Text("The final amount is sent to the payment screen.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .padding(18)
        .background(.white.opacity(0.95))
        .clipShape(RoundedRectangle(cornerRadius: 24))
        .shadow(color: .black.opacity(0.08), radius: 14, x: 0, y: 7)
    }

    private var paymentInfo: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: "lock.shield.fill")
                .font(.title3)
                .foregroundStyle(.green)

            VStack(alignment: .leading, spacing: 4) {
                Text("Secure checkout")
                    .font(.subheadline.weight(.semibold))

                Text("Choose your available payment method on the next screen.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }

            Spacer(minLength: 0)
        }
        .padding(16)
        .background(.white.opacity(0.75))
        .clipShape(RoundedRectangle(cornerRadius: 18))
    }

    private func detailItem(
        icon: String,
        title: String,
        value: String
    ) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Label(title, systemImage: icon)
                .font(.caption.weight(.semibold))
                .foregroundStyle(.secondary)

            Text(value)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.primary)
        }
    }

    private func priceRow(title: String, amount: Int) -> some View {
        HStack {
            Text(title)
                .foregroundStyle(.secondary)

            Spacer()

            Text("₹\(amount)")
                .fontWeight(.medium)
        }
        .font(.subheadline)
    }
}
