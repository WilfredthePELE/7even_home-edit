import 'package:flutter/material.dart';
import '../api_service.dart';
import '../theme.dart';
import 'listing_detail.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<dynamic> _props = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      _props = await ApiService.getProperties();
    } catch (_) {
      _props = [];
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bg,
      appBar: AppBar(
        backgroundColor: AppTheme.bg,
        title: Text('7even Homes', style: AppTheme.heading.copyWith(color: AppTheme.orange, fontSize: 24)),
        elevation: 0,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.orange))
          : RefreshIndicator(
              color: AppTheme.orange,
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  AppTheme.label('Premium shortlets in Port Harcourt', color: AppTheme.textMuted, size: 12),
                  const SizedBox(height: 16),
                  if (_props.isEmpty)
                    const Padding(padding: EdgeInsets.only(top: 40), child: Center(child: Text('No properties listed yet.', style: TextStyle(color: AppTheme.textMuted))))
                  else
                    ..._props.map((p) => _card(p)).toList(),
                  const SizedBox(height: 24),
                ],
              ),
            ),
    );
  }

  Widget _card(dynamic p) {
    final images = parseImages(p['images']);
    final img = images.isNotEmpty ? images[0] : '';
    return GestureDetector(
      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListingDetail(property: p))),
      child: Container(
        margin: const EdgeInsets.only(bottom: 22),
        decoration: AppTheme.glass(radius: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
                  child: AspectRatio(
                    aspectRatio: 4 / 5,
                    child: img.isNotEmpty
                        ? Image.network(
                            img,
                            width: double.infinity,
                            fit: BoxFit.cover,
                            // web uses grayscale 10% -> color on hover; here we keep a subtle desaturated look
                            color: const Color.fromARGB(255, 230, 230, 230),
                            colorBlendMode: BlendMode.saturation,
                            errorBuilder: (_, __, ___) => _placeholder(),
                          )
                        : _placeholder(),
                  ),
                ),
                Positioned(
                  top: 14,
                  left: 14,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                    decoration: BoxDecoration(color: AppTheme.orange, borderRadius: BorderRadius.circular(999)),
                    child: AppTheme.label((p['type'] ?? 'RENT').toString().toUpperCase(), color: Colors.white, size: 9),
                  ),
                ),
                Positioned(
                  top: 12,
                  right: 12,
                  child: Container(
                    width: 38,
                    height: 38,
                    decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                    child: const Icon(Icons.bookmark_border, size: 18, color: Colors.grey),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AppTheme.label(p['neighborhood']?.toString() ?? '', size: 11),
                            const SizedBox(height: 4),
                            Text((p['title'] ?? '').toString().toUpperCase(),
                                style: AppTheme.heading.copyWith(fontSize: 18, color: AppTheme.text)),
                          ],
                        ),
                      ),
                      Row(
                        children: [
                          const Icon(Icons.star, size: 11, color: AppTheme.midnight),
                          const SizedBox(width: 2),
                          Text((p['rating'] ?? '4.9').toString(), style: AppTheme.heading.copyWith(fontSize: 11, color: AppTheme.text)),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Container(
                    decoration: BoxDecoration(border: Border(top: BorderSide(color: AppTheme.border.withOpacity(0.6)))),
                    padding: const EdgeInsets.only(top: 14),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AppTheme.label('LEASE', color: AppTheme.orange, size: 11),
                            const SizedBox(height: 2),
                            Text('₦${_fmt(p['price'])}', style: AppTheme.heading.copyWith(fontSize: 18, color: AppTheme.orange)),
                          ],
                        ),
                        Row(
                          children: [
                            _spec(Icons.king_bed, p['beds']),
                            const SizedBox(width: 14),
                            _spec(Icons.bathtub, p['baths']),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _spec(IconData icon, dynamic val) => Row(
        children: [
          Icon(icon, size: 15, color: AppTheme.textMuted),
          const SizedBox(width: 4),
          Text(val?.toString() ?? '-', style: AppTheme.heading.copyWith(fontSize: 11, color: AppTheme.textMuted)),
        ],
      );

  Widget _placeholder() => Container(
        color: AppTheme.cardMuted,
        child: const Center(child: Icon(Icons.image, color: AppTheme.textMuted, size: 40)),
      );

  String _fmt(dynamic v) {
    if (v == null) return '0';
    return v.toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},');
  }
}
