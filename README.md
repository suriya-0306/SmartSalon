# Smart Salon

Smart Salon is a multi-platform salon booking and hairstyle preview system powered by a shared PHP REST API and MySQL database.

## Repository Structure

```text
SmartSalon/
├── app/        # iOS SwiftUI application (Xcode project, assets, MediaPipe face_landmarker.task)
├── web/        # React + Vite + TypeScript web application (customer & admin portals)
└── backend/    # PHP REST API, Razorpay payment verification endpoints, migrations, and DB schema
```

- **iOS App:** See [`app/`](app/)
- **Web App:** See [`web/README.md`](web/README.md)
- **Backend & Database:** See [`backend/`](backend/), [`backend/database/schema.sql`](backend/database/schema.sql), and [`backend/migrations/`](backend/migrations/)
