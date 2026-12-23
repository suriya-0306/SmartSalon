import SwiftUI

struct SplashScreen: View {
    @State private var logoScale: CGFloat = 0.65
    @State private var contentOpacity: Double = 0
    @State private var glowScale: CGFloat = 0.9
    @State private var goToLogin = false

    private let goldLight = Color(red: 1.0, green: 0.90, blue: 0.52)
    private let gold = Color(red: 0.95, green: 0.68, blue: 0.18)
    private let navy = Color(red: 0.07, green: 0.09, blue: 0.20)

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

            Circle()
                .fill(.white.opacity(0.13))
                .frame(width: 260, height: 260)
                .offset(x: -150, y: -300)

            Circle()
                .fill(.white.opacity(0.10))
                .frame(width: 220, height: 220)
                .offset(x: 160, y: 330)

            VStack(spacing: 22) {
                logoMark

                VStack(spacing: 10) {
                    HStack(spacing: 9) {
                        Text("SMART")
                            .foregroundStyle(goldLight)

                        Text("SALON")
                            .foregroundStyle(.white)
                    }
                    .font(.system(size: 34, weight: .black, design: .rounded))
                    .tracking(1.5)
                    .shadow(color: navy.opacity(0.25), radius: 5, y: 3)

                    HStack(spacing: 9) {
                        Rectangle()
                            .fill(goldLight)
                            .frame(width: 30, height: 2)

                        Text("BEST STYLIST FOR YOU")
                            .font(.system(size: 12, weight: .bold, design: .rounded))
                            .tracking(1.8)
                            .foregroundStyle(.white)

                        Rectangle()
                            .fill(goldLight)
                            .frame(width: 30, height: 2)
                    }
                }

                ProgressView()
                    .tint(.white)
                    .padding(.top, 10)
            }
            .scaleEffect(logoScale)
            .opacity(contentOpacity)
        }
        .onAppear {
            withAnimation(.spring(response: 0.8, dampingFraction: 0.65)) {
                logoScale = 1
                contentOpacity = 1
            }

            withAnimation(
                .easeInOut(duration: 1.5)
                    .repeatForever(autoreverses: true)
            ) {
                glowScale = 1.07
            }

            DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
                goToLogin = true
            }
        }
        .background {
            NavigationLink(
                destination: LoginPage(),
                isActive: $goToLogin
            ) {
                EmptyView()
            }
            .hidden()
        }
    }

    private var logoMark: some View {
        ZStack {
            Circle()
                .fill(gold.opacity(0.25))
                .frame(width: 245, height: 245)
                .scaleEffect(glowScale)

            Circle()
                .stroke(
                    LinearGradient(
                        colors: [goldLight, gold, goldLight],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    lineWidth: 4
                )
                .frame(width: 215, height: 215)

            Circle()
                .fill(
                    LinearGradient(
                        colors: [
                            Color(red: 0.15, green: 0.18, blue: 0.35),
                            navy
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .frame(width: 195, height: 195)
                .overlay {
                    Circle()
                        .stroke(.white.opacity(0.18), lineWidth: 1)
                        .padding(8)
                }

            // Prominent gold S monogram
            Text("S")
                .font(.system(size: 174, weight: .black, design: .serif))
                .italic()
                .foregroundStyle(
                    LinearGradient(
                        colors: [goldLight, gold, goldLight],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .shadow(color: .black.opacity(0.35), radius: 4, x: 3, y: 5)
                .offset(x: -5, y: 8)

            // Stylized salon professional
            Image(systemName: "person.fill")
                .font(.system(size: 65, weight: .regular))
                .foregroundStyle(.white)
                .shadow(color: navy.opacity(0.5), radius: 3, y: 2)
                .offset(x: 8, y: -20)

            // Scissors detail
            Image(systemName: "scissors")
                .font(.system(size: 36, weight: .bold))
                .foregroundStyle(goldLight)
                .shadow(color: navy.opacity(0.6), radius: 3, y: 2)
                .rotationEffect(.degrees(-35))
                .offset(x: 51, y: 48)

            Image(systemName: "sparkle")
                .font(.system(size: 22, weight: .bold))
                .foregroundStyle(goldLight)
                .offset(x: 70, y: -67)

            Image(systemName: "sparkle")
                .font(.system(size: 14, weight: .bold))
                .foregroundStyle(.white)
                .offset(x: -72, y: 51)
        }
        .frame(width: 250, height: 250)
        .shadow(color: navy.opacity(0.25), radius: 18, y: 10)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Smart Salon stylist logo")
    }
}
