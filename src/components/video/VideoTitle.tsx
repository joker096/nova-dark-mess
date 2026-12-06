import React from 'react';

interface VideoTitleProps {
  title?: string;
}

export const VideoTitle: React.FC<VideoTitleProps> = ({ title }) => {
  if (!title) return null;

  return (
    <div
      className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group"
      aria-hidden="true"
    >
      <span className="bg-black/70 backdrop-blur text-xs px-2 py-1 rounded text-white">{title}</span>
    </div>
  );
};

export default VideoTitle;