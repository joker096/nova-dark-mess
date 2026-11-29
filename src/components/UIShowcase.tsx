import { useState } from 'react';
import { MeshRadar } from './MeshRadar';
import { MeshMap } from './MeshMap';
import {IconVideo as Video, IconSearch as Search, IconPalette as Palette, IconPin as Pin, IconLock as Lock, IconFolder as Folder} from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import {
  NovaButton,
  NovaInput,
  NovaToggle,
  NovaCard,
  NovaModal,
  Avatar,
  NovaSelectableButton,
  NovaColorChip,
  NovaNavButton,
  ScrollableRow} from '../lib/ui';

export const UIShowcase = () => {
  const { t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [toggle1, setToggle1] = useState(true);
  const [toggle2, setToggle2] = useState(false);

  return (
    <div className="p-8 md:p-12 space-y-8 max-w-4xl mx-auto">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--nova-text-primary)]">{t('uiShowcase.title')}</h1>
        <p className="text-[var(--nova-text-secondary)]">{t('uiShowcase.subtitle')}</p>
      </div>

      {/* NovaButton */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">NovaButton</h2>
        <div className="flex flex-wrap gap-3">
          <NovaButton variant="ghost" size="sm" onClick={() => {}}>
            Ghost SM
          </NovaButton>
          <NovaButton variant="ghost" size="md" onClick={() => {}}>
            Ghost MD
          </NovaButton>
          <NovaButton variant="ghost" size="lg" onClick={() => {}}>
            Ghost LG
          </NovaButton>
          <NovaButton variant="accent" size="sm" onClick={() => {}}>
            Accent
          </NovaButton>
          <NovaButton variant="accent-ghost" onClick={() => {}}>
            Accent Ghost
          </NovaButton>
          <NovaButton variant="danger" onClick={() => {}}>
            Danger
          </NovaButton>
          <NovaButton variant="ghost" badge="3" onClick={() => {}}>
            {t('uiShowcase.withBadge')}
          </NovaButton>
          <NovaButton variant="ghost" disabled onClick={() => {}}>
            {t('uiShowcase.disabled')}
          </NovaButton>
          <NovaButton variant="ghost" onClick={() => setModalOpen(true)} title={t('uiShowcase.openModal')}>
            <Video className="w-3.5 h-3.5 mr-1.5" />
            {t('uiShowcase.openModal')}
          </NovaButton>
        </div>
      </section>

      {/* NovaInput */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">NovaInput</h2>
        <div className="space-y-4 max-w-md">
          <NovaInput label={t('uiShowcase.username')} placeholder={t('uiShowcase.enterUsername')} />
          <NovaInput label={t('uiShowcase.email')} placeholder="email@example.com" error={t('uiShowcase.invalidEmail')} />
          <NovaInput
            label={t('uiShowcase.bio')}
            placeholder={t('uiShowcase.tellAboutYourself')}
            helperText={t('uiShowcase.max200Chars')}
          />
          <NovaInput label={t('uiShowcase.disabledInput')} placeholder={t('uiShowcase.cannotEdit')} disabled />
        </div>
      </section>

      {/* NovaToggle */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">NovaToggle</h2>
        <div className="space-y-4 max-w-md">
          <NovaToggle label={t('uiShowcase.notifications')} checked={toggle1} onChange={setToggle1} />
          <NovaToggle label={t('uiShowcase.vibration')} checked={toggle2} onChange={setToggle2} />
          <NovaToggle label={t('uiShowcase.disabledToggle')} disabled />
        </div>
      </section>

      {/* NovaCard */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">NovaCard</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <NovaCard variant="default" padding="md">
            <div className="text-sm text-[#8c919d]">{t('uiShowcase.default')}</div>
          </NovaCard>
          <NovaCard variant="elevated" padding="md">
            <div className="text-sm text-[#8c919d]">{t('uiShowcase.elevated')}</div>
          </NovaCard>
          <NovaCard variant="outline" padding="md">
            <div className="text-sm text-[#8c919d]">{t('uiShowcase.outline')}</div>
          </NovaCard>
          <NovaCard variant="accent" padding="md">
            <div className="text-sm text-[var(--nova-accent-color,#ff4e18)]">{t('uiShowcase.accent')}</div>
          </NovaCard>
        </div>
      </section>

      {/* Avatar */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">Avatar</h2>
        <div className="flex items-center gap-4">
          <Avatar name="Katie Rogers" size="xl" status="online" />
          <Avatar name="Kurt Cobain" size="l" status="away" />
          <Avatar name="Offline User" size="m" status="offline" />
          <Avatar name="Single" size="sm" />
          <Avatar size="m" />
        </div>
        <div className="mt-4 text-xs text-[#6b7280]">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>{t('uiShowcase.online')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
            <span>{t('uiShowcase.away')}</span>
          </div>
        </div>
      </section>

      {/* NovaColorChip */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">NovaColorChip</h2>
        <div className="flex gap-2">
          <NovaColorChip gradient="from-[#1E3A8A] to-[#3B82F6]" label="Sapphire" selected onClick={() => {}}>
            Sapphire
          </NovaColorChip>
          <NovaColorChip gradient="from-[#6B21A8] to-[#A855F7]" label="Amethyst" onClick={() => {}}>
            Amethyst
          </NovaColorChip>
          <NovaColorChip gradient="from-[#047857] to-[#10B981]" label="Emerald" locked onClick={() => {}}>
            Emerald
          </NovaColorChip>
        </div>
      </section>
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">NovaSelectableButton</h2>
        <div className="flex gap-2">
          <NovaSelectableButton selected icon={<Video className="w-4 h-4" />} label="Video" onClick={() => {}}>
            Video
          </NovaSelectableButton>
          <NovaSelectableButton icon={<Search className="w-4 h-4" />} label="Search" onClick={() => {}}>
            Search
          </NovaSelectableButton>
          <NovaSelectableButton icon={<Palette className="w-4 h-4" />} label="Wallpaper" onClick={() => {}}>
            Wallpaper
          </NovaSelectableButton>
          <NovaSelectableButton disabled icon={<Lock className="w-4 h-4" />} label="Premium" onClick={() => {}}>
            Premium
          </NovaSelectableButton>
        </div>
      </section>
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">NovaNavButton</h2>
        <div className="flex gap-4">
          <NovaNavButton active icon={<Video className="w-5 h-5" />} label="Chats" onClick={() => {}}>
            Chats
          </NovaNavButton>
          <NovaNavButton icon={<Search className="w-5 h-5" />} label="Channels" onClick={() => {}}>
            Channels
          </NovaNavButton>
          <NovaNavButton icon={<Folder className="w-5 h-5" />} label="Folders" onClick={() => {}}>
            Folders
          </NovaNavButton>
          <NovaNavButton icon={<Pin className="w-5 h-5" />} label="Profile" onClick={() => {}}>
            Profile
          </NovaNavButton>
        </div>
      </section>
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">MeshRadar</h2>
        <p className="text-[var(--nova-text-secondary)] text-sm mb-4">
          Визуализация меш-сети: узлы, соединения, маршрутизация, статус в реальном времени.
        </p>
        <MeshRadar className="h-[400px]" />
      </section>
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">MeshMap (real map)</h2>
        <p className="text-[var(--nova-text-secondary)] text-sm mb-4">
          Реальная карта меш-сети на базе OpenStreetMap: узлы, связи, статусы.
        </p>
        <div className="h-[400px] w-full">
          <MeshMap />
        </div>
      </section>
      <NovaButton variant="accent" onClick={() => setModalOpen(true)} title={t('uiShowcase.openDemoModal')}>
        {t('uiShowcase.openModalDemo')}
      </NovaButton>

      {/* NovaModal */}
      <NovaModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('uiShowcase.demoModal')}
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-[var(--nova-text-primary)]">{t('uiShowcase.modalDescription')}</p>
          <div className="flex gap-3 pt-4">
            <NovaButton variant="ghost" onClick={() => setModalOpen(false)}>
              {t('uiShowcase.cancel')}
            </NovaButton>
            <NovaButton variant="accent" onClick={() => setModalOpen(false)}>
              {t('uiShowcase.save')}
            </NovaButton>
          </div>
        </div>
      </NovaModal>

      {/* ScrollableRow */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">ScrollableRow</h2>
        <p className="text-[var(--nova-text-secondary)] text-sm mb-4">Горизонтальный скролл без видимого скроллбара:</p>
        <ScrollableRow wheelScroll={true} gap="2" className="border border-[var(--nova-border-color)] p-2 rounded-xl">
          {['📷', '📍', '📄', '🎤', '❌'].map((icon, i) => (
            <NovaButton
              key={i}
              variant="ghost"
              size="sm"
              onClick={() => {}}
              title={t('uiShowcase.item', { defaultValue: `Item ${i + 1}` })}
            >
              <span className="text-lg">{icon}</span>
            </NovaButton>
          ))}
        </ScrollableRow>
      </section>

      {/* TransportManager */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">TransportManager</h2>
        <p className="text-[var(--nova-text-secondary)] text-sm mb-4">
          Переключатель транспорта: WebRTC, WebSocket, Mesh, Tor с авто-фейловером.
        </p>
        <div className="space-y-2">
          <NovaButton variant="ghost" size="sm" onClick={() => {}} disabled>
            {t('uiShowcase.webRTC')}
          </NovaButton>
          <NovaButton variant="ghost" size="sm" onClick={() => {}} disabled>
            {t('uiShowcase.webSocket')}
          </NovaButton>
          <NovaButton variant="ghost" size="sm" onClick={() => {}} disabled>
            {t('uiShowcase.meshRelay')}
          </NovaButton>
          <NovaButton variant="ghost" size="sm" onClick={() => {}} disabled>
            {t('uiShowcase.torSocks5')}
          </NovaButton>
        </div>
        <div className="mt-3 text-[10px] text-[var(--nova-text-secondary)] flex gap-4">
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--nova-text-primary)]" />
            <span>{t('uiShowcase.autoFailoverEnabled')}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--nova-text-primary)]" />
            <span>{t('uiShowcase.probeInterval30s')}</span>
          </div>
        </div>
      </section>

      {/* MeshRoutingTable */}
      <section className="rounded-2xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] p-6">
        <h2 className="text-lg font-semibold text-[var(--nova-text-primary)] mb-4">MeshRoutingTable</h2>
        <p className="text-[var(--nova-text-secondary)] text-sm mb-4">
          Таблица маршрутизации меш-сети с TTL-экспирацией и метриками надёжности.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[10px]">
          <div className="bg-[var(--nova-surface)] p-3 rounded-xl border border-[var(--nova-border-color)]">
            <div className="text-[var(--nova-text-muted)] text-[9px] mb-1">Active routes</div>
            <div className="text-[var(--nova-text-primary)] font-mono">0</div>
          </div>
          <div className="bg-[var(--nova-surface)] p-3 rounded-xl border border-[var(--nova-border-color)]">
            <div className="text-[var(--nova-text-muted)] text-[9px] mb-1">Default TTL</div>
            <div className="text-[var(--nova-text-primary)] font-mono">300s</div>
          </div>
          <div className="bg-[var(--nova-surface)] p-3 rounded-xl border border-[var(--nova-border-color)]">
            <div className="text-[var(--nova-text-muted)] text-[9px] mb-1">Max routes</div>
            <div className="text-[var(--nova-text-primary)] font-mono">1000</div>
          </div>
          <div className="bg-[var(--nova-surface)] p-3 rounded-xl border border-[var(--nova-border-color)]">
            <div className="text-[var(--nova-text-muted)] text-[9px] mb-1">Expiry interval</div>
            <div className="text-[var(--nova-text-primary)] font-mono">60s</div>
          </div>
        </div>
      </section>
    </div>
  );
};












