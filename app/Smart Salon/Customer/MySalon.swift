import SwiftUI

// MARK: - MAIN VIEW

struct MySalonView: View {
    let salon = Salon(
        name: "Suriya Salon",
        rating: "4.8",
        status: "Open Now",
        services: [
            "Haircut",
            "Beard Trim",
            "Shave",
            "Hair Coloring",
            "Hair Wash",
            "Hair Spa",
            "Head Massage",
            "Facial",
            "Manicure",
            "Pedicure",
            "Hair Styling",
            "Bridal Makeup"
        ],
        address: "No:209, Chennai–Bangalore Highway, Thandalam",
        images: ["image 1", "image 2", "image 3"]
    )

    @State private var selectedService: String? = nil

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                HStack {
                    Text("My Salon")
                        .font(.title2.weight(.bold))

                    Spacer()
                }
                .padding(.horizontal, 16)
                .padding(.top, 12)
                .padding(.bottom, 4)

                ScrollView(showsIndicators: false) {
                    SalonCardView(
                        salon: salon,
                        selectedService: $selectedService
                    )
                    .padding(.horizontal, 12)
                    .padding(.top, 8)
                    .padding(.bottom, 20)
                }
            }
            .background(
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
            )
        }
    }
}

// MARK: - SALON CARD VIEW

struct SalonCardView: View {
    let salon: Salon
    @Binding var selectedService: String?

    @State private var currentIndex = 0

    private let timer = Timer.publish(
        every: 3,
        on: .main,
        in: .common
    )
    .autoconnect()

    private let servicePrices: [String: Int] = [
        "Haircut": 300,
        "Beard Trim": 150,
        "Shave": 100,
        "Hair Coloring": 1200,
        "Hair Wash": 200,
        "Hair Spa": 800,
        "Head Massage": 400,
        "Facial": 600,
        "Manicure": 500,
        "Pedicure": 600,
        "Hair Styling": 350,
        "Bridal Makeup": 5000
    ]

    private var selectedServicePrice: Int {
        guard let selectedService else { return 0 }
        return servicePrices[selectedService] ?? 0
    }

    private var statusColor: Color {
        salon.status == "Open Now" ? .green : .gray
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            imageSlider

            VStack(alignment: .leading, spacing: 8) {
                HStack(alignment: .firstTextBaseline) {
                    Text(salon.name)
                        .font(.title3.weight(.bold))

                    Spacer()

                    Label(salon.rating, systemImage: "star.fill")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.orange)
                }

                Label {
                    Text(salon.address)
                        .font(.caption)
                        .fixedSize(horizontal: false, vertical: true)
                } icon: {
                    Image(systemName: "mappin.and.ellipse")
                }
                .foregroundStyle(.secondary)
            }

            Divider()
                .padding(.vertical, 2)

            HStack {
                Text("Available Services")
                    .font(.headline)

                Spacer()

                if selectedService != nil {
                    Text("Selected: 1")
                        .font(.caption.weight(.medium))
                        .foregroundStyle(.secondary)
                }
            }

            LazyVGrid(
                columns: [
                    GridItem(.flexible(), spacing: 8),
                    GridItem(.flexible(), spacing: 8)
                ],
                spacing: 8
            ) {
                ForEach(salon.services, id: \.self) { service in
                    ServiceChip(
                        title: service,
                        price: servicePrices[service] ?? 0,
                        isSelected: selectedService == service
                    )
                    .contentShape(RoundedRectangle(cornerRadius: 12))
                    .onTapGesture {
                        selectedService = service
                    }
                }
            }

            NavigationLink(
                destination: SlotBookingView(
                    selectedService: selectedService ?? "",
                    servicePrice: selectedServicePrice,
                    salonAddress: salon.address
                )
            ) {
                HStack {
                    Text("Book Appointment")
                        .font(.headline)

                    Spacer()

                    Image(systemName: "arrow.right")
                        .font(.headline)
                }
                .frame(maxWidth: .infinity)
                .padding(.horizontal, 16)
                .padding(.vertical, 13)
                .background(
                    selectedService == nil
                        ? Color.gray.opacity(0.75)
                        : Color(red: 0.43, green: 0.16, blue: 0.38)
                )
                .foregroundStyle(.white)
                .clipShape(Capsule())
            }
            .disabled(selectedService == nil)
            .padding(.top, 2)
        }
        .padding(14)
        .background(.white.opacity(0.82))
        .clipShape(RoundedRectangle(cornerRadius: 20))
        .shadow(color: .black.opacity(0.1), radius: 7, y: 4)
    }

    private var imageSlider: some View {
        ZStack(alignment: .topLeading) {
            TabView(selection: $currentIndex) {
                ForEach(Array(salon.images.enumerated()), id: \.offset) { index, imageName in
                    Image(imageName)
                        .resizable()
                        .scaledToFill()
                        .frame(maxWidth: .infinity)
                        .frame(height: 158)
                        .clipped()
                        .tag(index)
                }
            }
            .frame(height: 158)
            .tabViewStyle(.page(indexDisplayMode: .automatic))
            .clipShape(RoundedRectangle(cornerRadius: 15))
            .onReceive(timer) { _ in
                guard !salon.images.isEmpty else { return }

                withAnimation(.easeInOut(duration: 0.4)) {
                    currentIndex = (currentIndex + 1) % salon.images.count
                }
            }

            Text(salon.status)
                .font(.caption2.weight(.bold))
                .foregroundStyle(.white)
                .padding(.horizontal, 9)
                .padding(.vertical, 5)
                .background(statusColor)
                .clipShape(Capsule())
                .padding(9)
        }
    }
}

// MARK: - SERVICE CHIP

struct ServiceChip: View {
    let title: String
    let price: Int
    let isSelected: Bool

    var body: some View {
        VStack(spacing: 3) {
            Text(title)
                .font(.caption2.weight(.medium))
                .multilineTextAlignment(.center)
                .lineLimit(2)
                .minimumScaleFactor(0.8)

            Text("₹\(price)")
                .font(.system(size: 10, weight: .semibold))
        }
        .foregroundStyle(isSelected ? .white : .black.opacity(0.85))
        .frame(maxWidth: .infinity, minHeight: 40)
        .padding(.horizontal, 5)
        .padding(.vertical, 4)
        .background(
            isSelected
                ? Color(red: 0.43, green: 0.16, blue: 0.38)
                : Color.white
        )
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .stroke(
                    isSelected
                        ? Color.white.opacity(0.7)
                        : Color.pink.opacity(0.12),
                    lineWidth: 1
                )
        }
    }
}

// MARK: - SALON MODEL

struct Salon: Identifiable {
    let id = UUID()
    let name: String
    let rating: String
    let status: String
    let services: [String]
    let address: String
    let images: [String]
}

// MARK: - PREVIEW

struct MySalonView_Previews: PreviewProvider {
    static var previews: some View {
        MySalonView()
    }
}
