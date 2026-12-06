import React from 'react';
import { VoiceMemoInput } from '../../VoiceMemoInput';
import { VideoMemoInput } from '../../VideoMemoInput';
import { VideoMessageInput } from '../../VideoMessageInput';
import type { VoiceMemoInputHandle } from '../../VoiceMemoInput';
import type { VideoMemoInputHandle } from '../../VideoMemoInput';
import type { VideoMessageInputHandle } from '../../VideoMessageInput';

interface VoiceVideoInputsProps {
  showVideoMemo: boolean;
  setShowVideoMemo: (value: boolean) => void;
  showVideoMessage: boolean;
  setShowVideoMessage: (value: boolean) => void;
  voiceMemoRef: React.RefObject<any>;
  videoMemoRef: React.RefObject<any>;
  videoMessageInputRef: React.RefObject<any>;
  onSendVoiceMemo: (note: any) => void;
  onScheduleVoiceMemo: (note: any) => void;
  onSendVideoMemo: (note: any) => void;
  onScheduleVideoMemo: (note: any) => void;
  onSendVideoMessage: (videoMessage: any) => void;
  onScheduleVideoMessage: (videoMessage: any) => void;
  recordedVoiceNote: any;
  setRecordedVoiceNote: React.Dispatch<React.SetStateAction<any>>;
  recordedVideoNote: any;
  setRecordedVideoNote: React.Dispatch<React.SetStateAction<any>>;
  recordedVideoMessage: any;
  setRecordedVideoMessage: React.Dispatch<React.SetStateAction<any>>;
  isScheduleModalOpen: boolean;
  setIsScheduleModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  disabled?: boolean;
}

export const VoiceVideoInputs: React.FC<VoiceVideoInputsProps> = ({
  showVideoMemo,
  setShowVideoMemo,
  showVideoMessage,
  setShowVideoMessage,
  voiceMemoRef,
  videoMemoRef,
  videoMessageInputRef,
  onSendVoiceMemo,
  onScheduleVoiceMemo,
  onSendVideoMemo,
  onScheduleVideoMemo,
  onSendVideoMessage,
  onScheduleVideoMessage,
  recordedVoiceNote,
  setRecordedVoiceNote,
  recordedVideoNote,
  setRecordedVideoNote,
  recordedVideoMessage,
  setRecordedVideoMessage,
  isScheduleModalOpen,
  setIsScheduleModalOpen,
  disabled = false,
}) => {
  if (!showVideoMemo && !showVideoMessage) {
    return (
      <>
        <VoiceMemoInput
          ref={voiceMemoRef}
          onSendVoiceMemo={(note: any) => {
            // This would be handled by parent
          }}
          onScheduleVoiceMemo={(note: any) => {
            setRecordedVoiceNote(note);
            setIsScheduleModalOpen(true);
          }}
          disabled={false}
        />
      </>
    );
  }

  return (
    <>
      {showVideoMemo && (
        <VideoMemoInput
          ref={videoMemoRef}
          onSendVideoMemo={(note: any) => {
            setRecordedVideoNote(note);
            setIsScheduleModalOpen(true);
            setShowVideoMemo(false);
          }}
          onScheduleVideoMemo={(note: any) => {
            setRecordedVideoNote(note);
            setIsScheduleModalOpen(true);
            setShowVideoMemo(false);
          }}
          disabled={false}
        />
      )}
      {showVideoMessage && (
        <VideoMessageInput
          ref={videoMessageInputRef}
          onSendVideoMessage={(videoMessage: any) => {
            // This would be handled by parent
          }}
          onScheduleVideoMessage={(videoMessage: any) => {
            setRecordedVideoMessage(videoMessage);
            setIsScheduleModalOpen(true);
            setShowVideoMessage(false);
          }}
          disabled={false}
        />
      )}
    </>
  );
};