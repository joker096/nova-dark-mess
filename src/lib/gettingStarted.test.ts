import { afterEach, describe, expect, it } from 'vitest';
import {
  consumeGettingStartedGuide,
  GETTING_STARTED_PENDING_KEY,
  queueGettingStartedGuide,
} from './gettingStarted';

describe('getting started guide launch flag', () => {
  afterEach(() => localStorage.removeItem(GETTING_STARTED_PENDING_KEY));

  it('queues the guide after setup and consumes the flag only once', () => {
    queueGettingStartedGuide();
    expect(consumeGettingStartedGuide()).toBe(true);
    expect(consumeGettingStartedGuide()).toBe(false);
  });

  it('does not show the guide to existing users without the pending flag', () => {
    expect(consumeGettingStartedGuide()).toBe(false);
  });
});
