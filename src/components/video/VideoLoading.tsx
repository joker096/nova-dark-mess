import React from 'react';
import { IconLoader as Loader } from '@tabler/icons-react';

interface VideoLoadingProps {
  isLoading: boolean;
}

export const VideoLoading: React.FC<VideoLoadingProps> = ({ isLoading }) => {
  if (!isLoading) return null;

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
      <Loader className="w-10 h-10 sm:w-11 sm:h-11 text-white animate-spin" aria-hidden="true" />
      <span className="sr-only">Loading video...</span>
    </div>
  );
};

export default VideoLoading;