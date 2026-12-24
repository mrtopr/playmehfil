import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:playmehfil_app/core/api_client.dart';
import 'package:playmehfil_app/main.dart';
import 'package:playmehfil_app/state/library_provider.dart';
import 'package:playmehfil_app/state/player_provider.dart';
import 'package:provider/provider.dart';

void main() {
  testWidgets('Mehfil app boots with providers', (WidgetTester tester) async {
    final api = ApiClient();
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          ChangeNotifierProvider.value(value: PlayerProvider(api)),
          ChangeNotifierProvider.value(value: AuthProvider(api)),
          ChangeNotifierProvider.value(value: LibraryProvider()),
        ],
        child: const MehfilApp(),
      ),
    );
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
