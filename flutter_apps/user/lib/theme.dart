import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Mirrors the 7even Homes web design system.
class AppTheme {
  // Web palette (from index.css :root / .dark)
  static const Color orange = Color(0xFFD35400); // primary "thick orange"
  static const Color orangeAccent = Color(0xE67E22); // accent lighter orange
  static const Color midnight = Color(0xFF2C3E50); // success / peace blue

  static const Color bg = Color(0xFF020617); // .dark background
  static const Color card = Color(0xFF0F172A); // .dark card
  static const Color cardMuted = Color(0xFF1E293B); // .dark muted
  static const Color text = Color(0xFFF8FAFC); // .dark foreground
  static const Color textMuted = Color(0xFF94A3B8); // .dark muted-foreground
  static const Color border = Color(0xFF1E293B);

  static TextStyle get heading => GoogleFonts.manrope(
        fontWeight: FontWeight.w700,
        letterSpacing: -0.5,
        color: text,
      );
  static TextStyle get body => GoogleFonts.manrope(color: text);

  static ThemeData get dark => ThemeData(
        scaffoldBackgroundColor: bg,
        primaryColor: orange,
        colorScheme: const ColorScheme.dark(
          primary: orange,
          secondary: orangeAccent,
          surface: card,
          background: bg,
        ),
        useMaterial3: true,
        textTheme: TextTheme(
          displayLarge: heading,
          displayMedium: heading,
          titleLarge: heading,
          bodyLarge: body,
          bodyMedium: body,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: bg,
          elevation: 0,
          iconTheme: IconThemeData(color: text),
        ),
        bottomNavigationBarTheme: const BottomNavigationBarThemeData(
          backgroundColor: bg,
          selectedItemColor: orange,
          unselectedItemColor: textMuted,
        ),
      );

  // Glass card decoration (web: white card, rounded-3xl, border)
  static BoxDecoration glass({double radius = 24}) => BoxDecoration(
        color: card,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: border.withOpacity(0.6)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.35), blurRadius: 24, offset: const Offset(0, 8)),
        ],
      );

  // Uppercase tracking-widest label (web: text-xs font-bold uppercase tracking-widest text-gray-400)
  static Text label(String t, {Color color = textMuted, double size = 11}) => Text(
        t.toUpperCase(),
        style: GoogleFonts.manrope(fontWeight: FontWeight.w800, letterSpacing: 2, fontSize: size, color: color),
      );
}
