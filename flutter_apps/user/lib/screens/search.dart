import 'package:flutter/material.dart';
import '../api_service.dart';
import '../theme.dart';
import 'listing_detail.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _q = TextEditingController();
  List<dynamic> _results = [];
  bool _loading = false;

  Future<void> _search() async {
    setState(() => _loading = true);
    try {
      _results = await ApiService.getProperties(q: _q.text.trim().isNotEmpty ? _q.text.trim() : null);
    } catch (_) {
      _results = [];
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bg,
      appBar: AppBar(backgroundColor: AppTheme.bg, title: Text('Search', style: AppTheme.heading.copyWith(fontSize: 18, color: AppTheme.text))),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _q,
                    style: const TextStyle(color: AppTheme.text),
                    decoration: InputDecoration(
                      hintText: 'Neighborhood, type, keyword…',
                      hintStyle: const TextStyle(color: AppTheme.textMuted),
                      filled: true,
                      fillColor: AppTheme.card,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: AppTheme.border)),
                    ),
                    onSubmitted: (_) => _search(),
                  ),
                ),
                const SizedBox(width: 10),
                IconButton(style: IconButton.styleFrom(backgroundColor: AppTheme.orange), onPressed: _search, icon: const Icon(Icons.search, color: Colors.white)),
              ],
            ),
            const SizedBox(height: 16),
            if (_loading) const CircularProgressIndicator(color: AppTheme.orange),
            ..._results.map((p) {
              final images = parseImages(p['images']);
              final img = images.isNotEmpty ? images[0] : '';
              return Container(
                margin: const EdgeInsets.only(bottom: 12),
                decoration: AppTheme.glass(radius: 16),
                child: ListTile(
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListingDetail(property: p))),
                  leading: ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: SizedBox(
                      width: 56,
                      height: 56,
                      child: img.isNotEmpty
                          ? Image.network(img, fit: BoxFit.cover, errorBuilder: (_, __, ___) => Container(color: AppTheme.cardMuted))
                          : Container(color: AppTheme.cardMuted),
                    ),
                  ),
                  title: Text(p['title'] ?? '', style: AppTheme.heading.copyWith(fontSize: 15, color: AppTheme.text)),
                  subtitle: Text('${p['neighborhood'] ?? ''} · ₦${_fmt(p['price'])}', style: AppTheme.body.copyWith(color: AppTheme.textMuted, fontSize: 13)),
                  trailing: const Icon(Icons.arrow_forward_ios, size: 14, color: AppTheme.orange),
                ),
              );
            }).toList(),
          ],
        ),
      ),
    );
  }

  String _fmt(dynamic v) {
    if (v == null) return '0';
    return v.toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (m) => '${m[1]},');
  }
}
