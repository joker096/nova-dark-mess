import React, { useCallback } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { NovaButton, NovaToggle, NovaSelect, Typography } from '../../../lib/ui';
import { IconContrast as Contrast, IconTypography as Font, IconKeyboard as Keyboard, IconEye as Eye, IconHandClick as Touch, IconZoom as Zoom, IconUserCircle as UserCircle } from '@tabler/icons-react';

export const AccessibilityTab: React.FC = () => {
  const { t } = useLanguage();
  const { state, updateAppSetting } = useSettings();

  const fontSize = state.app?.fontSize || 'medium';
  const highContrast = state.app?.highContrast || false;
  const dynamicType = state.app?.dynamicType !== false;

  const handleFontSizeChange = useCallback((value: string) => {
    updateAppSetting('fontSize', value as 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge');
  }, [updateAppSetting]);

  const handleHighContrastChange = useCallback((value: boolean) => {
    updateAppSetting('highContrast', value);
  }, [updateAppSetting]);

  const handleDynamicTypeChange = useCallback((value: boolean) => {
    updateAppSetting('dynamicType', value);
  }, [updateAppSetting]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6">
      {/* Vision */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Eye className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <Typography.Title size="md">{t('settings.accessibility.vision')}</Typography.Title>
        </div>

        <div className="space-y-4 bg-[var(--nova-surface-raised)]/50 border border-[var(--nova-border-subtle)] rounded-2xl p-4">
          {/* High Contrast */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <Contrast className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Label className="font-medium">{t('settings.accessibility.highContrast')}</Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.accessibility.highContrastDesc')}</Typography.Caption>
              </div>
            </div>
            <NovaToggle
              checked={highContrast}
              onChange={handleHighContrastChange}
              aria-label={t('settings.accessibility.highContrast')}
            />
          </div>

          <div className="border-t border-[var(--nova-border-subtle)] pt-4"></div>

          {/* Dynamic Type */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <Font className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Label className="font-medium">{t('settings.accessibility.dynamicType')}</Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.accessibility.dynamicTypeDesc')}</Typography.Caption>
              </div>
            </div>
            <NovaToggle
              checked={dynamicType}
              onChange={handleDynamicTypeChange}
              aria-label={t('settings.accessibility.dynamicType')}
            />
          </div>

          <div className="border-t border-[var(--nova-border-subtle)] pt-4"></div>

          {/* Font Size */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <UserCircle className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Label className="font-medium">{t('settings.accessibility.fontSize')}</Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.accessibility.fontSizeDesc')}</Typography.Caption>
              </div>
            </div>
            <NovaSelect
              value={fontSize}
              onChange={handleFontSizeChange}
              options={[
                { value: 'small', label: t('settings.accessibility.fontSizeSmall') },
                { value: 'medium', label: t('settings.accessibility.fontSizeMedium') },
                { value: 'large', label: t('settings.accessibility.fontSizeLarge') },
                { value: 'xlarge', label: t('settings.accessibility.fontSizeXLarge') },
                { value: 'xxlarge', label: t('settings.accessibility.fontSizeXXLarge') },
              ]}
              className="w-full max-w-xs"
            />
          </div>
        </div>
      </section>

      {/* Interaction */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Touch className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <Typography.Title size="md">{t('settings.accessibility.interaction')}</Typography.Title>
        </div>

        <div className="space-y-4 bg-[var(--nova-surface-raised)]/50 border border-[var(--nova-border-subtle)] rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <Zoom className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Label className="font-medium">{t('settings.accessibility.zoomOnTap')}</Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.accessibility.zoomOnTapDesc')}</Typography.Caption>
              </div>
            </div>
            <NovaToggle
              checked={false}
              onChange={() => {}}
              aria-label={t('settings.accessibility.zoomOnTap')}
            />
          </div>

          <div className="border-t border-[var(--nova-border-subtle)] pt-4"></div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <Keyboard className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Label className="font-medium">{t('settings.accessibility.fullKeyboardAccess')}</Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.accessibility.fullKeyboardAccessDesc')}</Typography.Caption>
              </div>
            </div>
            <NovaToggle
              checked={false}
              onChange={() => {}}
              aria-label={t('settings.accessibility.fullKeyboardAccess')}
            />
          </div>
        </div>
      </section>

      {/* Motion */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Zoom className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <Typography.Title size="md">{t('settings.accessibility.motion')}</Typography.Title>
        </div>

        <div className="space-y-4 bg-[var(--nova-surface-raised)]/50 border border-[var(--nova-border-subtle)] rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <Zoom className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Label className="font-medium">{t('settings.accessibility.reduceMotion')}</Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.accessibility.reduceMotionDesc')}</Typography.Caption>
              </div>
            </div>
            <NovaToggle
              checked={false}
              onChange={() => {}}
              aria-label={t('settings.accessibility.reduceMotion')}
            />
          </div>

          <div className="border-t border-[var(--nova-border-subtle)] pt-4"></div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
                <Zoom className="w-5 h-5 text-[var(--nova-accent-color)]" />
              </div>
              <div>
                <Typography.Label className="font-medium">{t('settings.accessibility.autoPlayVideo')}</Typography.Label>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.accessibility.autoPlayVideoDesc')}</Typography.Caption>
              </div>
            </div>
            <NovaToggle
              checked={true}
              onChange={() => {}}
              aria-label={t('settings.accessibility.autoPlayVideo')}
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default AccessibilityTab;