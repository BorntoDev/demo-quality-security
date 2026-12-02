# RMS Mobile (Flutter)

Mobile app ของ Request Management System — ใช้ Backend API เดียวกับ Web

```bash
flutter pub get
flutter run                                                          # API: http://localhost:4000/api (Android emulator: 10.0.2.2)
flutter run --dart-define=API_BASE_URL=http://<host-ip>:4000/api      # อุปกรณ์จริง
flutter analyze
flutter test                     # unit + widget tests
flutter test --coverage
flutter test integration_test -d <device-id>   # ต้องรัน API + seed ก่อน
```

## Screens

Login · Dashboard · Request List (My requests / All requests) · Create Request · Request Detail · Admin Approval · Profile / Logout

## Structure

```text
lib/
├── main.dart                 # composition root (สร้าง dependency จริง)
├── app.dart                  # Providers + MaterialApp + AuthGate
├── core/
│   ├── config/               # API_BASE_URL (--dart-define)
│   ├── theme/                # design tokens (ตรงกับ web) + ThemeData
│   ├── network/              # ApiClient (inject http.Client) + ApiException
│   ├── storage/              # TokenStorage (secure / in-memory)
│   └── widgets/              # loading / error / empty views, brand
└── features/
    ├── auth/                 # data / domain / presentation (AuthController, LoginScreen)
    ├── requests/             # repository, models, rules (validators), screens, widgets
    ├── dashboard/  admin/  profile/  home/
```

Dependency injection: `RequestsRepository` และ `AuthController` ถูกส่งผ่าน `provider` — widget test แทนด้วย fake ได้ (`test/helpers/test_app.dart`)

Material ถูกแยกเป็น package `material_ui` ตั้งแต่ Flutter 3.50 จึง import `package:material_ui/material_ui.dart`
