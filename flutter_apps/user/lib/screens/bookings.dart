import 'package:flutter/material.dart';
import '../api_service.dart';

class BookingsScreen extends StatefulWidget {
  const BookingsScreen({super.key});
  @override
  State<BookingsScreen> createState() => _BookingsScreenState();
}

class _BookingsScreenState extends State<BookingsScreen> {
  List<dynamic> _bookings = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      _bookings = await ApiService.myBookings();
    } catch (_) {
      _bookings = [];
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0a0d14),
      appBar: AppBar(backgroundColor: const Color(0xFF0a0d14), title: const Text('My bookings', style: TextStyle(color: Colors.white))),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFFf97316)))
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: _bookings.isEmpty
                    ? [const Center(child: Padding(padding: EdgeInsets.only(top: 40), child: Text('No bookings yet.', style: TextStyle(color: Colors.grey))))]
                    : _bookings.map((b) => Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(color: const Color(0xFF11151c), borderRadius: BorderRadius.circular(12)),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Booking #${b['id'].toString().substring(0, 8)}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                              const SizedBox(height: 4),
                              Text('Check-in: ${b['check_in'] ?? '-'}  ·  Check-out: ${b['check_out'] ?? '-'}', style: const TextStyle(color: Colors.grey, fontSize: 13)),
                              Text('Guests: ${b['guests'] ?? '?'}', style: const TextStyle(color: Colors.grey, fontSize: 13)),
                            ],
                          ),
                        )).toList(),
              ),
            ),
    );
  }
}
