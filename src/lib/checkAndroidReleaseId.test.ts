import { describe, expect, it } from 'vitest';
import { validateAndroidReleaseIdentifier } from '../../scripts/check-android-release-id.mjs';

describe('Google Play Android Application ID guard', () => {
  it('rejects the current temporary E2E identifier', () => {
    expect(() =>
      validateAndroidReleaseIdentifier('com.messanger.e2e', 'com.messanger.e2e'),
    ).toThrow(/temporary E2E Application ID/);
  });

  it.each(['com.example.nova', 'com.test.nova', 'com.nova.debug', 'com.nova.placeholder'])(
    'rejects placeholder package segments in %s',
    (identifier) => {
      expect(() => validateAndroidReleaseIdentifier(identifier, identifier)).toThrow(/placeholder segment/);
    },
  );

  it('rejects invalid Android package syntax', () => {
    expect(() => validateAndroidReleaseIdentifier('nova', 'nova')).toThrow(/Invalid Android Application ID/);
    expect(() => validateAndroidReleaseIdentifier('com.nova-app', 'com.nova-app')).toThrow(/Invalid Android Application ID/);
  });

  it('rejects a mismatch between Tauri and Android Gradle identifiers', () => {
    expect(() =>
      validateAndroidReleaseIdentifier('app.nova.messenger', 'com.messanger.e2e'),
    ).toThrow(/Application ID mismatch/);
  });

  it('accepts a syntactically valid permanent ID when both build definitions match', () => {
    expect(
      validateAndroidReleaseIdentifier('app.nova.messenger', 'app.nova.messenger'),
    ).toBe('app.nova.messenger');
  });
});
