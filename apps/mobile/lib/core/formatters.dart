import 'package:intl/intl.dart';

final _date = DateFormat('d MMM y');
final _dateTime = DateFormat('d MMM y, HH:mm');

/// "2 Dec 2026"
String formatDate(DateTime value) => _date.format(value.toLocal());

/// "2 Dec 2026, 14:30"
String formatDateTime(DateTime value) => _dateTime.format(value.toLocal());

/// "Uma Patel" -> "UP"
String initialsOf(String name) {
  final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).take(2);
  return parts.map((p) => p[0].toUpperCase()).join();
}
