import 'dart:convert';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

/// Normalize the property `images` field to a List<String> of URLs.
/// The API returns it as a JSON string (e.g. "[\"https://...\"]") or a Postgres
/// array string ("{https://...,https://...}") or already an array.
List<String> parseImages(dynamic raw) {
  if (raw == null) return [];
  if (raw is List) return raw.map((e) => e.toString()).where((e) => e.isNotEmpty).toList();
  if (raw is String) {
    final s = raw.trim();
    if (s.isEmpty) return [];
    // Postgres array literal: {a,b}
    if (s.startsWith('{') && s.endsWith('}')) {
      return s.substring(1, s.length - 1)
          .split(',')
          .map((e) => e.trim().replaceAll('"', '').replaceAll("'", ''))
          .where((e) => e.isNotEmpty)
          .toList();
    }
    try {
      final decoded = jsonDecode(s);
      if (decoded is List) return decoded.map((e) => e.toString()).where((e) => e.isNotEmpty).toList();
    } catch (_) {
      // single URL as raw string
      return [s];
    }
  }
  return [];
}

class ApiService {
  static String get base => dotenv.env['API_BASE'] ?? 'https://7even-homes-beta.vercel.app';

  static const _tokenKey = '7even_token';
  static const _userKey = '7even_user';

  // ---- token / session ----
  static Future<void> setSession(String token, Map<String, dynamic> user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    await prefs.setString(_userKey, jsonEncode(user));
  }

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_tokenKey);
  }

  static Future<Map<String, dynamic>?> getStoredUser() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_userKey);
    if (raw == null) return null;
    return jsonDecode(raw) as Map<String, dynamic>;
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    await prefs.remove(_userKey);
  }

  static Future<Map<String, String>> _headers({bool auth = true}) async {
    final h = {'Content-Type': 'application/json'};
    if (auth) {
      final t = await getToken();
      if (t != null) h['Authorization'] = 'Bearer $t';
    }
    return h;
  }

  static Future<dynamic> _request(String method, String path,
      {Map<String, dynamic>? body, bool auth = true}) async {
    final uri = Uri.parse('$base$path');
    final res = await http.Request(method, uri)
      ..headers.addAll(await _headers(auth: auth))
      ..body = body != null ? jsonEncode(body) : '';
    final streamed = await res.send();
    final resp = await http.Response.fromStream(streamed);
    final data = resp.body.isNotEmpty ? jsonDecode(resp.body) : {};
    if (resp.statusCode >= 400) {
      throw Exception(data['error'] ?? 'Request failed (${resp.statusCode})');
    }
    return data;
  }

  // ---- auth ----
  static Future<Map<String, dynamic>> register(String email, String password, String fullName) async {
    final d = await _request('POST', '/api/auth/register',
        body: {'email': email, 'password': password, 'full_name': fullName}, auth: false);
    await setSession(d['token'], d['user']);
    return d;
  }

  static Future<Map<String, dynamic>> login(String email, String password) async {
    final d = await _request('POST', '/api/auth/login',
        body: {'email': email, 'password': password}, auth: false);
    await setSession(d['token'], d['user']);
    return d;
  }

  static Future<Map<String, dynamic>> me() async {
    return await _request('GET', '/api/auth/me');
  }

  // ---- properties ----
  static Future<List<dynamic>> getProperties(
      {String? q, String? neighborhood, int? minBeds, int? maxPrice, String? type}) async {
    final query = <String, String>{};
    if (q != null) query['q'] = q;
    if (neighborhood != null) query['neighborhood'] = neighborhood;
    if (minBeds != null) query['minBeds'] = minBeds.toString();
    if (maxPrice != null) query['maxPrice'] = maxPrice.toString();
    if (type != null) query['type'] = type;
    final qs = query.entries.map((e) => '${e.key}=${Uri.encodeComponent(e.value)}').join('&');
    final d = await _request('GET', '/api/properties${qs.isNotEmpty ? '?$qs' : ''}');
    return d['properties'] as List<dynamic>;
  }

  static Future<Map<String, dynamic>> getProperty(String id) async {
    final d = await _request('GET', '/api/properties/$id');
    return d['property'] as Map<String, dynamic>;
  }

  // ---- bookings ----
  static Future<List<dynamic>> myBookings() async {
    final d = await _request('GET', '/api/bookings/me');
    return d['bookings'] as List<dynamic>;
  }

  static Future<Map<String, dynamic>> createBooking(
      String propertyId, String checkIn, String checkOut, int guests) async {
    final d = await _request('POST', '/api/bookings',
        body: {'property_id': propertyId, 'check_in': checkIn, 'check_out': checkOut, 'guests': guests});
    return d;
  }

  // ---- AI concierge "7" ----
  static Future<String> chat(List<Map<String, String>> messages) async {
    final d = await _request('POST', '/api/ai/chat', body: {'messages': messages});
    return d['reply'] as String;
  }

  static Future<Map<String, dynamic>> getSettings() async {
    final d = await _request('GET', '/api/settings', auth: false);
    return d;
  }
}
