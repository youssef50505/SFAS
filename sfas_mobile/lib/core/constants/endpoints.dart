class Endpoints {
  // Set at build time: flutter run --dart-define=SFAS_API_BASE_URL=https://api.example.com/api/v1
  // The default points at the host machine as seen from the Android emulator.
  static const String baseUrl = String.fromEnvironment(
    'SFAS_API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8080/api/v1',
  );

  // Auth
  static const String login = '/auth/login';

  // Vendors
  static const String vendors = '/vendors';
  static String vendorDetails(String id) => '/vendors/$id';

  // Bills
  static const String bills = '/bills';
  static String billDetails(String id) => '/bills/$id';
  static String updateBillStatus(String id) => '/bills/$id/status';

  // Funds
  static const String funds = '/funds';
  static String updateFundStatus(String id) => '/funds/$id/status';

  // Items
  static const String items = '/items';
  static String itemDetails(String id) => '/items/$id';

  // Reports
  static const String reports = '/reports';

  // Notifications
  static const String notifications = '/notifications';

  // Collections
  static const String collectionsMetrics = '/collections/metrics';
}
