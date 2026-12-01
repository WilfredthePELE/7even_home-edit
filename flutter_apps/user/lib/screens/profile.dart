import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../main.dart';
import '../api_service.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthModel>(context);
    final u = auth.user ?? {};
    return Scaffold(
      backgroundColor: const Color(0xFF0a0d14),
      appBar: AppBar(backgroundColor: const Color(0xFF0a0d14), title: const Text('Profile', style: TextStyle(color: Colors.white))),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const CircleAvatar(radius: 36, backgroundColor: Color(0xFFf97316), child: Icon(Icons.person, color: Colors.white, size: 36)),
            const SizedBox(height: 16),
            Text(u['full_name'] ?? u['email'] ?? 'Guest', style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text(u['email'] ?? '', style: const TextStyle(color: Colors.grey)),
            const SizedBox(height: 24),
            const Divider(color: Colors.grey),
            ListTile(leading: const Icon(Icons.home, color: Color(0xFFf97316)), title: const Text('Properties', style: TextStyle(color: Colors.white))),
            ListTile(leading: const Icon(Icons.support_agent, color: Color(0xFFf97316)), title: const Text('Support', style: TextStyle(color: Colors.white))),
            const Spacer(),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(backgroundColor: Colors.redAccent, padding: const EdgeInsets.symmetric(vertical: 14)),
                onPressed: () async { await auth.logout(); },
                child: const Text('Sign out', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
