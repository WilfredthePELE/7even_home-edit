import 'package:flutter/material.dart';
import '../api_service.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _msg = TextEditingController();
  final List<Map<String, String>> _messages = [];
  final List<Map<String, String>> _history = [];
  bool _busy = false;

  Future<void> _send() async {
    final text = _msg.text.trim();
    if (text.isEmpty) return;
    setState(() {
      _messages.add({'role': 'user', 'content': text});
      _history.add({'role': 'user', 'content': text});
      _busy = true;
      _msg.clear();
    });
    try {
      final reply = await ApiService.chat(_history);
      _history.add({'role': 'assistant', 'content': reply});
      if (mounted) setState(() => _messages.add({'role': 'assistant', 'content': reply}));
    } catch (e) {
      if (mounted) setState(() => _messages.add({'role': 'assistant', 'content': 'Sorry, I hit an error: ${e.toString().replaceFirst('Exception: ', '')}'}));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0a0d14),
      appBar: AppBar(
        backgroundColor: const Color(0xFF0a0d14),
        title: const Text('7 · Concierge', style: TextStyle(color: Color(0xFFf97316), fontWeight: FontWeight.bold)),
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(12),
              children: _messages.isEmpty
                  ? [const Padding(padding: EdgeInsets.only(top: 40), child: Center(child: Text('Hi, I\'m 7 — your 7even Homes concierge. Ask me to find a place!', style: TextStyle(color: Colors.grey))))]
                  : _messages.map((m) => Align(
                        alignment: m['role'] == 'user' ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.all(12),
                          constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
                          decoration: BoxDecoration(
                            color: m['role'] == 'user' ? const Color(0xFFf97316) : const Color(0xFF11151c),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(m['content'] ?? '', style: const TextStyle(color: Colors.white)),
                        ),
                      )).toList(),
            ),
          ),
          if (_busy) const LinearProgressIndicator(color: Color(0xFFf97316)),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _msg,
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(
                      hintText: 'Message 7…',
                      hintStyle: const TextStyle(color: Colors.grey),
                      filled: true, fillColor: const Color(0xFF11151c),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    onSubmitted: (_) => _send(),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton(style: IconButton.styleFrom(backgroundColor: Color(0xFFf97316)), onPressed: _busy ? null : _send, icon: const Icon(Icons.send, color: Colors.white)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
