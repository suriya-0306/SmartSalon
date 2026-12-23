import SwiftUI
import Combine
import UIKit

struct HomeView: View {
    @AppStorage("username") private var username = ""
    @State private var currentSlide = 0

    private let plum = Color(red: 0.43, green: 0.16, blue: 0.38)
    private let berry = Color(red: 0.68, green: 0.20, blue: 0.46)

    private let slides = [
        HairstyleSlide(
            imageName: "ActorHair1",
            title: "Textured quiff",
            subtitle: "Volume on top · tapered sides",
            symbol: "sparkles"
        ),
        HairstyleSlide(
            imageName: "ActorHair2",
            title: "Curly wolf cut",
            subtitle: "Natural curls · longer back",
            symbol: "scissors"
        ),
        HairstyleSlide(
            imageName: "ActorHair3",
            title: "Curly fringe",
            subtitle: "Soft curls · relaxed finish",
            symbol: "wind"
        ),
        HairstyleSlide(
            imageName: "ActorHair4",
            title: "Long wavy mullet",
            subtitle: "Long layers · wavy texture",
            symbol: "person.crop.square"
        ),
        HairstyleSlide(
            imageName: "ActorHair5",
            title: "Classic short crop",
            subtitle: "Short sides · neat texture",
            symbol: "person.fill"
        ),
        HairstyleSlide(
            imageName: "ActorHair6",
            title: "Silver swept-back",
            subtitle: "Brushed back · refined finish",
            symbol: "star"
        ),
        HairstyleSlide(
            imageName: "ActorHair7",
            title: "Voluminous side sweep",
            subtitle: "Full top · soft side part",
            symbol: "wind"
        ),
        HairstyleSlide(
            imageName: "ActorHair8",
            title: "Classic brushed-back",
            subtitle: "Natural volume · timeless shape",
            symbol: "sparkles"
        ),
        HairstyleSlide(
            imageName: "ActorHair9",
            title: "Silver crew cut",
            subtitle: "Close-cropped · sharp finish",
            symbol: "person.fill"
        ),
        HairstyleSlide(
            imageName: "ActorHair10",
            title: "Long textured layers",
            subtitle: "Side-swept fringe · added volume",
            symbol: "scissors"
        ),
        HairstyleSlide(
            imageName: "ActorHair11",
            title: "Modern textured quiff",
            subtitle: "Lifted volume · clean tapered sides",
            symbol: "sparkles"
        ),
    ]

    private let slideTimer = Timer.publish(
        every: 3.5,
        on: .main,
        in: .common
    ).autoconnect()

    private var displayName: String {
        let name = username.trimmingCharacters(in: .whitespacesAndNewlines)
        return name.isEmpty ? "Guest" : name
    }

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

                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 17) {
                        greetingSection
                        hairstyleCarousel

                        HStack(spacing: 8) {
                            Image(systemName: "sparkles")
                            Text("YOUR SALON SPACE")
                                .tracking(1.3)
                        }
                        .font(.caption.weight(.bold))
                        .foregroundStyle(plum.opacity(0.8))

                        LazyVGrid(
                            columns: [
                                GridItem(.flexible(), spacing: 12),
                                GridItem(.flexible(), spacing: 12)
                            ],
                            spacing: 12
                        ) {
                            NavigationLink(destination: FaceShapeResultPage()) {
                                HomeButton(
                                    title: "Try Hairstyles",
                                    subtitle: "Discover your look",
                                    icon: "wand.and.stars",
                                    colors: [
                                        Color(red: 0.58, green: 0.26, blue: 0.55),
                                        Color(red: 0.78, green: 0.35, blue: 0.61)
                                    ]
                                )
                            }
                            .buttonStyle(.plain)

                            NavigationLink(destination: MySalonView()) {
                                HomeButton(
                                    title: "My Salon",
                                    subtitle: "Explore services",
                                    icon: "scissors",
                                    colors: [
                                        Color(red: 0.76, green: 0.30, blue: 0.48),
                                        Color(red: 0.92, green: 0.44, blue: 0.58)
                                    ]
                                )
                            }
                            .buttonStyle(.plain)

                            NavigationLink(destination: BookingSuccessPage()) {
                                HomeButton(
                                    title: "Bookings",
                                    subtitle: "View appointments",
                                    icon: "calendar",
                                    colors: [
                                        Color(red: 0.45, green: 0.34, blue: 0.68),
                                        Color(red: 0.64, green: 0.43, blue: 0.76)
                                    ]
                                )
                            }
                            .buttonStyle(.plain)

                            NavigationLink(destination: ProfilePage()) {
                                HomeButton(
                                    title: "My Profile",
                                    subtitle: "Your account details",
                                    icon: "person.crop.circle",
                                    colors: [
                                        Color(red: 0.65, green: 0.25, blue: 0.56),
                                        Color(red: 0.86, green: 0.38, blue: 0.64)
                                    ]
                                )
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.horizontal, 18)
                    .padding(.top, 14)
                    .padding(.bottom, 20)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
            .onReceive(slideTimer) { _ in
                withAnimation(.easeInOut(duration: 0.5)) {
                    currentSlide = (currentSlide + 1) % slides.count
                }
            }
        }
    }

    private var greetingSection: some View {
        HStack(spacing: 12) {
            ZStack {
                RoundedRectangle(cornerRadius: 16)
                    .fill(
                        LinearGradient(
                            colors: [plum, berry],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )

                RoundedRectangle(cornerRadius: 16)
                    .stroke(.white.opacity(0.9), lineWidth: 2)

                Text("S")
                    .font(.system(size: 37, weight: .black, design: .serif))
                    .italic()
                    .foregroundStyle(
                        LinearGradient(
                            colors: [
                                Color(red: 1.0, green: 0.88, blue: 0.48),
                                Color(red: 0.96, green: 0.66, blue: 0.19)
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .shadow(color: .black.opacity(0.22), radius: 2, x: 1, y: 2)

                Image(systemName: "sparkle")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundStyle(.white)
                    .offset(x: 15, y: -15)
            }
            .frame(width: 52, height: 52)
            .shadow(color: plum.opacity(0.18), radius: 5, y: 3)
            .accessibilityLabel("Smart Salon S logo")

            VStack(alignment: .leading, spacing: 3) {
                Text("HELLO,")
                    .font(.caption2.weight(.bold))
                    .tracking(1.3)
                    .foregroundStyle(plum.opacity(0.7))

                Text(displayName)
                    .font(.system(size: 23, weight: .bold, design: .rounded))
                    .foregroundStyle(plum)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)

                Text("Find a style that feels like you.")
                    .font(.caption2)
                    .foregroundStyle(plum.opacity(0.75))
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }

            Spacer(minLength: 0)
        }
        .padding(.horizontal, 13)
        .padding(.vertical, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.white.opacity(0.68))
        .clipShape(RoundedRectangle(cornerRadius: 21))
    }

    private var hairstyleCarousel: some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack {
                Text("Hairstyle inspiration")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(plum)

                Spacer()

                HStack(spacing: 4) {
                    ForEach(slides.indices, id: \.self) { index in
                        Capsule()
                            .fill(
                                index == currentSlide
                                    ? berry
                                    : berry.opacity(0.25)
                            )
                            .frame(
                                width: index == currentSlide ? 15 : 6,
                                height: 6
                            )
                    }
                }
                .animation(.easeInOut(duration: 0.25), value: currentSlide)
            }

            TabView(selection: $currentSlide) {
                ForEach(Array(slides.enumerated()), id: \.offset) { index, slide in
                    hairstyleCard(slide)
                        .tag(index)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .frame(height: 184)
            .clipShape(RoundedRectangle(cornerRadius: 21))
        }
    }

    private func hairstyleCard(_ slide: HairstyleSlide) -> some View {
        GeometryReader { geometry in
            let photoWidth = geometry.size.width * 0.44

            HStack(spacing: 0) {
                Group {
                    if let photo = UIImage(named: slide.imageName) {
                        Image(uiImage: photo)
                            .resizable()
                            .scaledToFill()
                            .frame(
                                width: photoWidth,
                                height: geometry.size.height,
                                alignment: .top
                            )
                            .clipped()
                    } else {
                        ZStack {
                            LinearGradient(
                                colors: [
                                    Color(red: 0.45, green: 0.20, blue: 0.45),
                                    Color(red: 0.82, green: 0.32, blue: 0.57)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )

                            Image(systemName: slide.symbol)
                                .font(.system(size: 45, weight: .light))
                                .foregroundStyle(.white.opacity(0.65))
                        }
                        .frame(width: photoWidth, height: geometry.size.height)
                    }
                }

                VStack(alignment: .leading, spacing: 9) {
                    Text("STYLE INSPO")
                        .font(.system(size: 8, weight: .bold))
                        .tracking(1)
                        .foregroundStyle(.white.opacity(0.8))

                    Image(systemName: slide.symbol)
                        .font(.system(size: 20, weight: .semibold))
                        .foregroundStyle(
                            Color(red: 1.0, green: 0.86, blue: 0.45)
                        )

                    Text(slide.title)
                        .font(.system(size: 16, weight: .bold, design: .rounded))
                        .foregroundStyle(.white)
                        .fixedSize(horizontal: false, vertical: true)
                        .lineLimit(2)
                        .minimumScaleFactor(0.85)

                    Text(slide.subtitle)
                        .font(.caption2)
                        .foregroundStyle(.white.opacity(0.88))
                        .fixedSize(horizontal: false, vertical: true)
                        .lineLimit(2)
                        .minimumScaleFactor(0.85)

                    Spacer(minLength: 0)
                }
                .padding(11)
                .frame(
                    maxWidth: .infinity,
                    maxHeight: .infinity,
                    alignment: .topLeading
                )
                .background(
                    LinearGradient(
                        colors: [
                            Color(red: 0.48, green: 0.18, blue: 0.43),
                            Color(red: 0.72, green: 0.23, blue: 0.48)
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
            }
            .frame(width: geometry.size.width, height: geometry.size.height)
            .clipShape(RoundedRectangle(cornerRadius: 21))
            .overlay {
                RoundedRectangle(cornerRadius: 21)
                    .stroke(.white.opacity(0.5), lineWidth: 1)
            }
        }
        .frame(height: 184)
    }
}

private struct HairstyleSlide {
    let imageName: String
    let title: String
    let subtitle: String
    let symbol: String
}

struct HomeButton: View {
    let title: String
    var subtitle: String = ""
    var icon: String = "sparkles"
    var colors: [Color] = [
        Color(red: 0.58, green: 0.26, blue: 0.55),
        Color(red: 0.78, green: 0.35, blue: 0.61)
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack {
                Image(systemName: icon)
                    .font(.system(size: 18, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 36, height: 36)
                    .background(.white.opacity(0.2))
                    .clipShape(RoundedRectangle(cornerRadius: 12))

                Spacer()

                Image(systemName: "arrow.up.right")
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(.white.opacity(0.85))
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.system(size: 14, weight: .bold))
                    .foregroundStyle(.white)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)

                if !subtitle.isEmpty {
                    Text(subtitle)
                        .font(.caption2)
                        .foregroundStyle(.white.opacity(0.85))
                        .lineLimit(1)
                        .minimumScaleFactor(0.75)
                }
            }
        }
        .frame(maxWidth: .infinity, minHeight: 94, alignment: .leading)
        .padding(12)
        .background(
            LinearGradient(
                colors: colors,
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
        .clipShape(RoundedRectangle(cornerRadius: 19))
        .overlay {
            RoundedRectangle(cornerRadius: 19)
                .stroke(.white.opacity(0.35), lineWidth: 1)
        }
        .shadow(
            color: (colors.first ?? .purple).opacity(0.22),
            radius: 7,
            y: 4
        )
    }
}

struct HomeView_Previews: PreviewProvider {
    static var previews: some View {
        HomeView()
    }
}
