import test from 'node:test';
import assert from 'node:assert/strict';
import { createProviderProfileSchema } from './provider.schema';

test('verification requires both HTTPS documents and an unexpired license', () => {
  const schema = createProviderProfileSchema.pick({ license: true, identityDocumentUrl: true });
  const license = {
    number: 'Test', issuingBody: 'Example', expiresAt: '2099-05-01T23:59:59.999+03:00',
    documentUrl: 'https://example.org/license',
  };
  const identityDocumentUrl = 'https://example.org/id';
  assert.ok(schema.safeParse({ license, identityDocumentUrl }).success);
  assert.ok(!schema.safeParse({ license }).success);
  for (const documentUrl of [undefined, 'http://example.org', 'https://', 'https://user@example.org']) {
    assert.ok(!schema.safeParse({ license: { ...license, documentUrl }, identityDocumentUrl }).success);
  }
  for (const expiresAt of [undefined, '2000-01-01T00:00:00Z']) {
    assert.ok(!schema.safeParse({ license: { ...license, expiresAt }, identityDocumentUrl }).success);
  }
});
