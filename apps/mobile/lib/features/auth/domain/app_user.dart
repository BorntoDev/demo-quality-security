import 'package:rms_mobile/core/formatters.dart';

enum UserRole {
  user,
  admin;

  static UserRole fromJson(String value) => value == 'ADMIN' ? admin : user;

  String get label => this == admin ? 'Admin' : 'User';
}

class AppUser {
  const AppUser({required this.id, required this.email, required this.name, required this.role});

  factory AppUser.fromJson(Map<String, dynamic> json) => AppUser(
    id: json['id'] as int,
    email: json['email'] as String,
    name: json['name'] as String,
    role: UserRole.fromJson(json['role'] as String),
  );

  final int id;
  final String email;
  final String name;
  final UserRole role;

  bool get isAdmin => role == UserRole.admin;
  String get firstName => name.split(' ').first;
  String get initials => initialsOf(name);
}
