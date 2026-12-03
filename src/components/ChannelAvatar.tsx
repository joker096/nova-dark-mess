import React from 'react';
import { Avatar } from '../lib/ui/Avatar';

interface ChannelAvatarProps {
  avatar?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** @deprecated Use `Avatar` from `../lib/ui` directly. */
export const ChannelAvatar: React.FC<ChannelAvatarProps> = ({
  avatar,
  name,
  size = 'md',
  className,
}) => (
  <Avatar
    src={avatar}
    name={name}
    size={size}
    border
    channelType={avatar === 'ukraine_trident' ? 'ukraine' : 'default'}
    className={className}
  />
);
