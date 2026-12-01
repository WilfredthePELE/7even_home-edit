import 'package:flutter/material.dart';
import '../api_service.dart';
import '../theme.dart';

class ListingDetail extends StatefulWidget {
  final dynamic property;
  const ListingDetail({super.key, required this.property});

  @override
  State<ListingDetail> createState() => _ListingDetailState();
}

class _ListingDetailState extends State<ListingDetail> {
  bool _busy = false;

  Future<void> _book() async {
    setState(() => _busy = true);
    try {
      await ApiService.createBooking(
        widget.property['id'].toString(),
        DateTime.now().toIso8601String().split('T')[0],
        DateTime.now().add(const Duration(days: 3)).toIso8601String().split('T')[0],
        1,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Booking created!'), backgroundColor: AppTheme.orange));
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed: ${e.toString().replaceFirst('Exception: ', '')}'), backgroundColor: Colors.red));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.property;
    final images = parseImages(p['images']);
    final img = images.isNotEmpty ? images[0] : '';
    return Scaffold(
      backgroundColor: AppTheme.bg,
      appBar: AppBar(backgroundColor: AppTheme.bg, title: Text(p['title'] ?? '', style: AppTheme.heading.copyWith(fontSize: 18, color: AppTheme.text))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (img.isNotEmpty)
            ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: AspectRatio(
                aspectRatio: 4 / 3,
                child: Image.network(img, fit: BoxFit.cover,
                    color: const Color.fromARGB(255, 235, 235, 235), colorBlendMode: BlendMode.saturation,
                    errorBuilder: (_, __, ___) => Container(color: AppTheme.cardMuted, child: const Center(child: Icon(Icons.image, color: AppTheme.textMuted)))),
              ),
            ),
          const SizedBox(height: 18),
          AppTheme.label(p['neighborhood']?.toString() ?? '', size: 11),
          const SizedBox(height: 4),
          Text((p['title'] ?? '').toString().toUpperCase(), style: AppTheme.heading.copyWith(fontSize: 24)),
          const SizedBox(height: 10),
          Row(
            children: [
              _spec(Icons.king_bed, '${p['beds'] ?? '?'} Bed'),
              const SizedBox(width: 18),
              _spec(Icons.bathtub, '${p['baths'] ?? '?'} Bath'),
              const SizedBox(width: 18),
              _spec(Icons.square_foot, '${p['sqft'] ?? '?'} sqft'),
            ],
          ),
          const SizedBox(height: 16),
          AppTheme.label('LEASE', color: AppTheme.orange, size: 12),
          const SizedBox(height: 2),
          Text('₦${_fmt(p['price'])}', style: AppTheme.heading.copyWith(fontSize: 26, color: AppTheme.orange)),
          const SizedBox(height: 16),
          const Divider(color: AppTheme.border),
          const SizedBox(height: 12),
          AppTheme.label('DESCRIPTION', color: AppTheme.textMuted, size: 12),
          const SizedBox(height: 6),
          Text(p['description'] ?? 'No description provided.', style: AppTheme.body.copyWith(color: AppTheme.textMuted, fontSize: 14, height: 1.5)),
          const SizedBox(height: 28),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.orange, padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
            onPressed: _busy ? null : _book,
            child: _busy
                ? const SizedBox(height: 18, width: 18, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                : const Text('BOOK NOW', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, letterSpacing: 2)),
          ),
        ],
      ),
    );
  }

  Widget _spec(IconData icon, String label) => Row(
        children: [
          Icon(icon, size: 15, color: AppTheme.orange),
          const SizedBox(width: 5),
          Text(label, style: AppTheme.heading.copyWith(fontSize: 12, color: AppTheme.textMuted)),
        ],
      );

  String _fmt(dynamic v) {
    if (v == null) return '0';
    return v.toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},');
  }
}
