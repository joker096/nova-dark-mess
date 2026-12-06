import React, { useState, useEffect } from 'react';
import { IconPlus as Plus, IconEdit as Edit, IconTrash as TrashX, IconList as List, IconActivity as Activity } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { TOPIC_ICONS, TOPIC_COLORS, getRandomTopicIcon, getRandomTopicColor, type GroupTopic, createGroupTopic, updateGroupTopic, deleteGroupTopic, getAllGroupTopics, isForumGroup, setGroupForumEnabled, getGroupForumEnabled } from '../../lib/social/groupTopics';
import type { TFunction } from 'i18next';

interface GroupTopicsTabProps {
  groupId: string;
  t: TFunction<'translation', undefined>;
}

export const GroupTopicsTab: React.FC<GroupTopicsTabProps> = ({ groupId, t }) => {
  const [topics, setTopics] = useState<GroupTopic[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTopic, setEditingTopic] = useState<GroupTopic | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicIcon, setNewTopicIcon] = useState('');
  const [newTopicColor, setNewTopicColor] = useState('');

  const loadTopics = () => {
    if (groupId) {
      setTopics(getAllGroupTopics(groupId));
    }
  };

  useEffect(() => {
    loadTopics();
  }, [groupId]);

  const handleCreateTopic = () => {
    if (!newTopicTitle.trim()) return;
    const topic = createGroupTopic(groupId, newTopicTitle.trim(), 'current-user', {
      icon: newTopicIcon || getRandomTopicIcon(),
      color: newTopicColor || getRandomTopicColor(),
    });
    setTopics((prev) => [...prev, topic]);
    setShowCreateModal(false);
    setNewTopicTitle('');
    setNewTopicIcon('');
    setNewTopicColor('');
  };

  const handleUpdateTopic = () => {
    if (!editingTopic || !newTopicTitle.trim()) return;
    updateGroupTopic(groupId, editingTopic.id, {
      title: newTopicTitle.trim(),
      icon: newTopicIcon,
      color: newTopicColor,
    });
    loadTopics();
    setEditingTopic(null);
    setNewTopicTitle('');
    setNewTopicIcon('');
    setNewTopicColor('');
  };

  const handleDeleteTopic = (topicId: string) => {
    deleteGroupTopic(groupId, topicId);
    loadTopics();
  };

  const openEditModal = (topic: GroupTopic) => {
    setEditingTopic(topic);
    setNewTopicTitle(topic.title);
    setNewTopicIcon(topic.icon || '');
    setNewTopicColor(topic.color || '');
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Typography.Title size="md">{t('group.topics', { defaultValue: 'Topics' })}</Typography.Title>
        <button
          onClick={() => {
            setNewTopicTitle('');
            setNewTopicIcon(getRandomTopicIcon());
            setNewTopicColor(getRandomTopicColor());
            setShowCreateModal(true);
          }}
          className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-xs hover:opacity-90"
        >
          <Plus className="w-3 h-3 mr-1" />
          {t('group.createTopic', { defaultValue: 'Create Topic' })}
        </button>
      </div>

      {topics.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3">
            <List className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-[var(--nova-text-primary)]">{t('group.noTopics', { defaultValue: 'No topics yet' })}</p>
          <p className="text-xs text-[var(--nova-text-muted)] mt-1">{t('group.noTopicsDesc', { defaultValue: 'Create a topic to organize conversations' })}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {topics.map((topic) => (
            <div
              key={topic.id}
              className="p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: topic.color }}
                >
                  <span className="text-xs font-bold" style={{ color: '#fff' }}>{topic.icon}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--nova-text-primary)] truncate max-w-[200px]">{topic.title}</p>
                  <p className="nova-caption text-[var(--nova-text-muted)]">{t('group.topicMessageCount', { defaultValue: '{count} messages', count: topic.messageCount ?? 0 })}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => openEditModal(topic)}
                  className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition min-h-[44px] min-w-[44px]"
                  aria-label={t('common.edit', { defaultValue: 'Edit' })}
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteTopic(topic.id)}
                  className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition min-h-[44px] min-w-[44px]"
                  aria-label={t('common.delete', { defaultValue: 'Delete' })}
                >
                  <TrashX className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-5 max-w-sm w-full shadow-2xl space-y-4">
            <Typography.Title size="md">{editingTopic ? t('group.editTopic') : t('group.createTopic')}</Typography.Title>
            <div className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('group.topicTitle', { defaultValue: 'Title' })}</span>
                <input
                  value={newTopicTitle}
                  onChange={(e) => setNewTopicTitle(e.target.value)}
                  placeholder={t('group.topicTitlePlaceholder', { defaultValue: 'Enter topic title...' })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
                  autoFocus
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('group.topicIcon', { defaultValue: 'Icon' })}</span>
                <input
                  value={newTopicIcon}
                  onChange={(e) => setNewTopicIcon(e.target.value)}
                  placeholder={t('group.topicIconPlaceholder', { defaultValue: '📌' })}
                  maxLength={2}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60 text-center text-xl"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('group.topicColor', { defaultValue: 'Color' })}</span>
                <input
                  type="color"
                  value={newTopicColor}
                  onChange={(e) => setNewTopicColor(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[var(--nova-border-subtle)] cursor-pointer"
                />
              </label>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingTopic(null);
                  setNewTopicTitle('');
                  setNewTopicIcon('');
                  setNewTopicColor('');
                }}
                className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={editingTopic ? handleUpdateTopic : handleCreateTopic}
                className="flex-1 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm hover:opacity-90"
              >
                {editingTopic ? t('common.save') : t('group.createTopic')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};