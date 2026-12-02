import 'package:flutter/widgets.dart';

/// Design tokens — keep in sync with apps/web/src/app/globals.css
/// and docs/design-system.md.
abstract final class AppColors {
  // Brand palette
  static const softPink = Color(0xFFFFDBE8);
  static const pink = Color(0xFFFF94B2);
  static const coral = Color(0xFFF24455);
  static const crimson = Color(0xFFE5203A);
  static const burgundy = Color(0xFF660F24);
  static const deepBurgundy = Color(0xFF2B0013);

  // Semantic
  static const primary = crimson;
  static const primarySoft = Color(0xFFFFF0F4);
  static const ink = deepBurgundy;
  static const inkMuted = Color(0xFF6B5260);
  static const inkSubtle = Color(0xFF7D6772);
  static const canvas = Color(0xFFFCF8FA);
  static const surface = Color(0xFFFFFFFF);
  static const line = Color(0xFFF0E3E9);
  static const lineStrong = Color(0xFFE2CFD8);
  static const selected = softPink;

  // Status (always shown with an icon + label, never colour alone)
  static const pendingBg = Color(0xFFFFF7E6);
  static const pendingFg = Color(0xFF8A4B00);
  static const pendingBorder = Color(0xFFFBD38D);
  static const pendingIcon = Color(0xFFD97706);
  static const approvedBg = Color(0xFFECFDF3);
  static const approvedFg = Color(0xFF106B3A);
  static const approvedBorder = Color(0xFFA6E9C1);
  static const approvedIcon = Color(0xFF16A34A);
  static const rejectedBg = Color(0xFFFEF1F2);
  static const rejectedFg = Color(0xFFB4162C);
  static const rejectedBorder = Color(0xFFFBC4CB);
  static const rejectedIcon = Color(0xFFDC2626);

  // Review actions
  static const approve = Color(0xFF15803D);
  static const reject = Color(0xFFB4162C);
}

/// Gradient system — use sparingly.
abstract final class AppGradients {
  static const gradient1 = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AppColors.softPink, AppColors.pink],
  );
  static const gradient2 = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AppColors.softPink, AppColors.pink, AppColors.coral, AppColors.crimson],
    stops: [0, 0.35, 0.7, 1],
  );
  static const gradient3 = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AppColors.pink, AppColors.coral, AppColors.crimson, AppColors.burgundy],
    stops: [0, 0.35, 0.65, 1],
  );

  /// Header / hero surfaces (same as the web sidebar and login hero).
  static const gradient4 = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AppColors.burgundy, AppColors.deepBurgundy],
  );
}

/// 4-point spacing scale.
abstract final class AppSpacing {
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 24;
  static const double xxl = 32;
}

abstract final class AppRadius {
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 24;

  static const smAll = BorderRadius.all(Radius.circular(sm));
  static const mdAll = BorderRadius.all(Radius.circular(md));
  static const lgAll = BorderRadius.all(Radius.circular(lg));
  static const xlAll = BorderRadius.all(Radius.circular(xl));
}

abstract final class AppFonts {
  static const family = 'Inter';
}
