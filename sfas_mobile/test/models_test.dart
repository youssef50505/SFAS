import 'package:flutter_test/flutter_test.dart';
import 'package:sfas_mobile/core/constants/endpoints.dart';
import 'package:sfas_mobile/features/vendors/models/vendor.dart';

void main() {
  group('Vendor', () {
    test('fromJson reads the fields the API returns', () {
      final vendor = Vendor.fromJson({
        'id': 'v-1',
        'name': 'Cairo Paper Co',
        'contactEmail': 'sales@example.com',
        'phoneNumber': '01000000000',
        'taxId': '123-456',
        'address': 'Ismailia',
      });

      expect(vendor.id, 'v-1');
      expect(vendor.name, 'Cairo Paper Co');
      expect(vendor.contactEmail, 'sales@example.com');
      expect(vendor.address, 'Ismailia');
    });

    test('missing fields fall back to empty strings instead of throwing', () {
      final vendor = Vendor.fromJson({'id': 'v-2'});

      expect(vendor.id, 'v-2');
      expect(vendor.name, '');
      expect(vendor.taxId, '');
    });
  });

  test('Endpoints.baseUrl comes from SFAS_API_BASE_URL and ends with the API prefix', () {
    expect(Endpoints.baseUrl, isNotEmpty);
    expect(Endpoints.baseUrl.endsWith('/api/v1'), isTrue);
  });
}
