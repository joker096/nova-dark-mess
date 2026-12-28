/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProfileEditScreen } from './ProfileEditScreen';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => ({
      'common.back': 'Back',
      'common.done': 'Done',
      'profile.changeAvatar': 'Change avatar',
      'profile.removeAvatar': 'Remove avatar',
      'profile.title': 'Edit profile',
      'profile.name': 'Name',
      'profile.nickname': 'Nickname',
      'profile.nicknameReadOnly': 'Nickname is read-only',
      'profile.about': 'About',
      'profile.aboutPlaceholder': 'Tell us about yourself',
      'profile.status': 'Status',
      'profile.statusAvailable': 'Available',
      'common.online': 'Online',
      'common.busy': 'Busy',
      'common.offline': 'Offline',
      'profile.photosTitle': 'Photos',
    }[key] ?? key),
  }),
}));

const baseProps = {
  name: 'Alex',
  nickname: 'alex',
  status: 'Online',
  bio: '',
  avatar: 'data:image/png;base64,avatar',
  photos: [],
  onBack: vi.fn(),
  onSave: vi.fn(),
  onChangeAvatar: vi.fn(),
  onRemoveAvatar: vi.fn(),
};

describe('ProfileEditScreen touch targets', () => {
  it('keeps header, avatar and destructive actions at the 44px baseline', () => {
    render(<ProfileEditScreen {...baseProps} />);

    const header = screen.getByTestId('profile-edit-screen').querySelector('header') as HTMLElement;
    const title = screen.getByRole('heading', { name: 'Edit profile' });
    const doneAction = screen.getByTestId('profile-edit-done');
    expect(header.className).toContain('min-w-0');
    expect(header.className).toContain('gap-2');
    expect(title.className).toContain('min-w-0');
    expect(title.className).toContain('break-words');
    expect(title.className).toContain('flex-1');
    expect(doneAction.className).toContain('shrink-0');

    const back = screen.getByRole('button', { name: 'Back' });
    const done = screen.getByRole('button', { name: 'Done' });
    const avatarInput = screen.getByLabelText('Change avatar');
    const avatarAction = avatarInput.parentElement;
    const removeAvatar = screen.getByRole('button', { name: 'Remove avatar' });

    expect(back).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11');
    expect(done).toHaveClass('min-h-11');
    expect(avatarAction).toHaveClass('h-11', 'w-11');
    expect(removeAvatar).toHaveClass('min-h-11');
  });
});
