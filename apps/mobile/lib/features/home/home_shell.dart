import 'package:material_ui/material_ui.dart';

import 'package:rms_mobile/features/admin/admin_approval_screen.dart';
import 'package:rms_mobile/features/auth/domain/app_user.dart';
import 'package:rms_mobile/features/dashboard/dashboard_screen.dart';
import 'package:rms_mobile/features/profile/profile_screen.dart';
import 'package:rms_mobile/features/requests/presentation/request_list_screen.dart';

typedef _Tab = ({String label, IconData icon, IconData selectedIcon, WidgetBuilder builder});

/// Bottom navigation; the tabs depend on the role.
///   USER : Dashboard · My requests · Profile
///   ADMIN: Dashboard · Approvals · All requests · Profile
class HomeShell extends StatefulWidget {
  const HomeShell({super.key, required this.user});

  final AppUser user;

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;

  List<_Tab> _tabs(AppUser user) {
    final dashboard = (
      label: 'Dashboard',
      icon: Icons.dashboard_outlined,
      selectedIcon: Icons.dashboard,
      builder: (BuildContext _) =>
          DashboardScreen(user: user, onViewAll: () => setState(() => _index = 1)),
    );
    final profile = (
      label: 'Profile',
      icon: Icons.person_outline,
      selectedIcon: Icons.person,
      builder: (BuildContext _) => ProfileScreen(user: user),
    );

    if (user.isAdmin) {
      return [
        dashboard,
        (
          label: 'Approvals',
          icon: Icons.fact_check_outlined,
          selectedIcon: Icons.fact_check,
          builder: (BuildContext _) => const AdminApprovalScreen(),
        ),
        (
          label: 'All requests',
          icon: Icons.list_alt_outlined,
          selectedIcon: Icons.list_alt,
          builder: (BuildContext _) =>
              const RequestListScreen(title: 'All requests', showRequester: true),
        ),
        profile,
      ];
    }
    return [
      dashboard,
      (
        label: 'My requests',
        icon: Icons.description_outlined,
        selectedIcon: Icons.description,
        builder: (BuildContext _) => const RequestListScreen(
          title: 'My requests',
          showCreateButton: true,
          emptyMessage: 'Tap "New request" to submit your first one.',
        ),
      ),
      profile,
    ];
  }

  @override
  Widget build(BuildContext context) {
    final tabs = _tabs(widget.user);
    return Scaffold(
      // A new key per tab rebuilds the screen, so data is fresh every time a tab is opened
      body: KeyedSubtree(key: ValueKey(_index), child: tabs[_index].builder(context)),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (index) => setState(() => _index = index),
        destinations: [
          for (final tab in tabs)
            NavigationDestination(
              icon: Icon(tab.icon),
              selectedIcon: Icon(tab.selectedIcon),
              label: tab.label,
            ),
        ],
      ),
    );
  }
}
