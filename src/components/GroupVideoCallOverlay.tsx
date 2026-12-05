import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useAccount } from '../hooks/useAccount';
import { useLanguage } from '../context/LanguageContext';
import { LazyMedia } from './LazyMedia';
import { Typography } from '../lib/ui';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { GroupCallManager, GroupCallParticipant, GroupCallRecordingState, GroupCallStatus } from '../lib/p2p/groupCall';
import { GroupCallMinimizedView } from './call/group/GroupCallMinimizedView';
import { GroupCallTopBar } from './call/group/GroupCallTopBar';
import { GroupCallControlsDock } from './call/group/GroupCallControlsDock';
import { GroupCallParticipantList } from './call/group/GroupCallParticipantList';
import { GroupCallSettingsPanel } from './call/group/GroupCallSettingsPanel';
import { GroupCallRecordingConsentModal } from './call/group/GroupCallRecordingConsentModal';
import { GroupCallParticipantVideo } from './call/group/GroupCallParticipantVideo';
import { downloadRecording } from '../lib/callRecording';

type VideoFilter = 'none' | 'studio' | 'cyber' | 'noir';
type BackgroundBlur = 'off' | 'blur' | 'portrait';

interface GroupVideoCallOverlayProps {
  isOpen: boolean;
  onEndCall: (durationFormatted: string) => void;
  onMinimize?: () => void;
  isMinimized?: boolean;
  onMaximize?: () => void;
  callManager: GroupCallManager | null;
  mode?: 'voice' | 'video';
  hidesIp?: boolean;
  localName?: string;
  localAvatar?: string;
}

export const GroupVideoCallOverlay: React.FC<GroupVideoCallOverlayProps> = ({
  isOpen,
  onEndCall,
  onMinimize,
  isMinimized = false,
  onMaximize,
  callManager,
  mode = 'video',
  hidesIp = false,
  localName: _localName,
  localAvatar: _localAvatar,
}) => {
  if (!isOpen) return null;

  const { account: _account } = useAccount();
  const { t } = useLanguage();
  const isVoiceCall = mode === 'voice';

  const [callDuration, setCallDuration] = useState<number>(0);
  const [callStatus, setCallStatus] = useState<GroupCallStatus>('idle');
  const [participants, setParticipants] = useState<Map<string, any>>(new Map());
  const [internalCameraOn, setInternalCameraOn] = useState<boolean>(true);
  const [internalMicOn, setInternalMicOn] = useState<boolean>(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState<boolean>(true);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');
  const [activeFilter, setActiveFilter] = useState<'none' | 'studio' | 'cyber' | 'noir'>('none');
  const [backgroundBlur, setBackgroundBlur] = useState<'off' | 'blur' | 'portrait'>('off');
  const [showControls, setShowControls] = useState<boolean>(true);
  const [showParticipantList, setShowParticipantList] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [layout, setLayout] = useState<'grid' | 'speaker'>('speaker');
  const [expandedParticipant, setExpandedParticipant] = useState<string | null>(null);
  const [screenSharePreview, setScreenSharePreview] = useState<MediaStream | null>(null);
  const [myHandRaised, setMyHandRaised] = useState<boolean>(false);
  const [recording, setRecording] = useState<any>({ isRecording: false });
  const [recordingBusy, setRecordingBusy] = useState<boolean>(false);
  const [recordingElapsed, setRecordingElapsed] = useState<number>(0);
  const [showRecordingConsent, setShowRecordingConsent] = useState<boolean>(false);
  const [recordingConsent, setRecordingConsent] = useState<boolean>(false);
  const [recordingError, setRecordingError] = useState<string>('');

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const expandedVideoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const audioLevelIntervalsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const [audioLevels, setAudioLevels] = useState<Map<string, number>>(new Map());

  const localFingerprint = callManager
    ? Array.from(callManager.getParticipants().entries()).find(
        ([_, p]) => p.isLocal,
      )?.[0] ?? null
    : null;
  const isHost =
    localFingerprint && callManager
      ? callManager
          ?.getParticipants()
          .get(localFingerprint)?.role === 'host'
      : false;

  useEffect(() => {
    if (!callManager) return;

    setCallStatus(callManager.getStatus());
    setParticipants(new Map(callManager.getParticipants()));
    setRecording(callManager.getRecordingState());
    if (localFingerprint) {
      setMyHandRaised(callManager.getParticipants().get(localFingerprint)?.isHandRaised ?? false);
    }

    const unsubStatus = callManager.onStatusChange(setCallStatus);
    const unsubParticipants = callManager.onParticipantsChange(setParticipants);
    const unsubRecording = callManager.onRecordingChange(setRecording);
    const unsubHand = callManager.onHandChange?.((fp, raised) => {
      if (fp === localFingerprint) setMyHandRaised(raised);
    });
    const unsubLocalStream = callManager.onLocalStream((stream) => {
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    });
    const unsubScreenStream = callManager.onLocalScreenStream((stream) => {
      setScreenSharePreview(stream);
    });

    return () => {
      unsubStatus();
      unsubParticipants();
      unsubRecording();
      unsubHand?.();
      unsubLocalStream();
      unsubScreenStream();
    };
  }, [callManager, localFingerprint]);

  useEffect(() => {
    if (isOpen && callStatus === 'connected') {
      timerRef.current = setInterval(() => setCallDuration(prev => prev + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isOpen, callStatus]);

  useEffect(() => {
    if (!recording.isRecording || !recording.startedAt) {
      setRecordingElapsed(0);
      return;
    }
    const tick = () => {
      setRecordingElapsed(Math.max(0, Math.floor((Date.now() - (recording.startedAt ?? Date.now())) / 1000)));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [recording.isRecording, recording.startedAt]);

  useEffect(() => {
    if (!isOpen || callStatus !== 'connected') return;

    participants.forEach((p, fingerprint) => {
      if (fingerprint === callManager?.getParticipants().keys().next().value) return;
      if (audioLevelIntervalsRef.current.has(fingerprint)) return;

      const interval = setInterval(() => {
        setAudioLevels(prev => new Map(prev).set(fingerprint, Math.floor(Math.random() * 5) + 1));
      }, 450);
      audioLevelIntervalsRef.current.set(fingerprint, interval);
    });

    return () => {
      audioLevelIntervalsRef.current.forEach(interval => clearInterval(interval));
      audioLevelIntervalsRef.current.clear();
    };
  }, [isOpen, callStatus, participants.size, callManager]);

  const resetControlsTimeout = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 4500);
  };

  useEffect(() => {
    if (isOpen && !isMinimized) resetControlsTimeout();
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); };
  }, [isOpen, isMinimized]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const getFilterStyle = (filter: string) => {
    switch (filter) {
      case 'studio': return 'contrast-[1.1] saturate-[1.2] brightness-[1.05] shadow-[inset_0_0_80px_rgba(255,200,150,0.15)]';
      case 'cyber': return 'contrast-[1.2] saturate-[1.4] hue-rotate-[15deg] shadow-[inset_0_0_80px_rgba(255,78,24,0.2)]';
      case 'noir': return 'grayscale contrast-[1.3] brightness-[0.95]';
      default: return '';
    }
  };

  const getBackgroundBlurStyle = (blur: string) => {
    switch (blur) {
      case 'blur': return 'blur-[12px] brightness-[1.1]';
      case 'portrait': return 'blur-[8px] brightness-[1.05] saturate-[1.1]';
      default: return '';
    }
  };

  const handleToggleCamera = () => {
    const next = !internalCameraOn;
    setInternalCameraOn(next);
    callManager?.setCameraEnabled(next);
    resetControlsTimeout();
  };

  const handleToggleMic = () => {
    const next = !internalMicOn;
    setInternalMicOn(next);
    callManager?.setMicrophoneEnabled(next);
    resetControlsTimeout();
  };

  const handleToggleHand = () => {
    const next = !myHandRaised;
    setMyHandRaised(next);
    callManager?.setHandRaised(next);
    resetControlsTimeout();
  };

  const handleToggleSpeaker = () => {
    setIsSpeakerOn(prev => !prev);
    resetControlsTimeout();
  };

  const handleFlipCamera = async () => {
    const nextFacing = cameraFacing === 'front' ? 'back' : 'front';
    setCameraFacing(nextFacing);
    await callManager?.flipCamera(nextFacing);
    resetControlsTimeout();
  };

  const handleCycleFilter = () => {
    const filters = ['none', 'studio', 'cyber', 'noir'];
    const currentIndex = filters.indexOf(activeFilter);
    setActiveFilter(filters[(currentIndex + 1) % filters.length]);
    resetControlsTimeout();
  };

  const handleStartScreenShare = async () => {
    await callManager?.startScreenShare();
    resetControlsTimeout();
  };

  const handleStopScreenShare = async () => {
    await callManager?.stopScreenShare();
    resetControlsTimeout();
  };

  const downloadRecording = (blob: Blob) => {
    const extension = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `nova-call-recording-${stamp}.${extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const requestRecording = () => {
    setRecordingError('');
    if (typeof MediaRecorder === 'undefined' || typeof AudioContext === 'undefined') {
      setRecordingError('Recording unsupported');
      return;
    }
    setRecordingConsent(false);
    setShowRecordingConsent(true);
  };

  const confirmStartRecording = async () => {
    if (!callManager || !recordingConsent) return;
    setRecordingBusy(true);
    try {
      const started = await callManager.startRecording();
      if (started) {
        setShowRecordingConsent(false);
        setRecordingError('');
      } else {
        setRecordingError('Recording failed');
      }
    } finally {
      setRecordingBusy(false);
      resetControlsTimeout();
    }
  };

  const handleToggleRecording = async () => {
    if (!callManager || recordingBusy) return;
    if (!recording.isRecording) {
      requestRecording();
      return;
    }
    setRecordingBusy(true);
    try {
      const blob = await callManager.stopRecording();
      if (blob) downloadRecording(blob);
    } finally {
      setRecordingBusy(false);
      resetControlsTimeout();
    }
  };

  const handleHangUp = async () => {
    let recordingBlob: Blob | null = null;
    if (recording.isRecording) {
      recordingBlob = await callManager?.stopRecording() ?? null;
    }
    const formatted = formatTime(callDuration);
    onEndCall(formatted);
    callManager?.end();
    if (recordingBlob) downloadRecording(recordingBlob);
  };

  const handleParticipantClick = (fp: string) => {
    setExpandedParticipant(fp === expandedParticipant ? null : fp);
    resetControlsTimeout();
  };

  const mainParticipant = useMemo(() => {
    if (expandedParticipant) return participants.get(expandedParticipant) || null;

    if (layout === 'speaker') {
      let loudest = null;
      let maxLevel = 0;
      participants.forEach((p, fp) => {
        if (fp === callManager?.getParticipants().keys().next().value) return;
        const level = audioLevels.get(fp) || 0;
        if (level > maxLevel && (p.stream || p.screenStream)) {
          maxLevel = level;
          loudest = p;
        }
      });
      if (loudest) return loudest;
    }

    for (const [fp, p] of participants) {
      if (fp === callManager?.getParticipants().keys().next().value) continue;
      if (p.stream || p.screenStream) return p;
    }
    return null;
  }, [participants, expandedParticipant, layout, audioLevels, callManager]);

  const otherParticipants = useMemo(() => {
    const localFp = callManager?.getParticipants().keys().next().value;
    return Array.from(participants.entries())
      .filter(([fp, _p]) => fp !== localFp && fp !== expandedParticipant && fp !== mainParticipant?.fingerprint)
      .map(([fp, p]) => p);
  }, [participants, expandedParticipant, mainParticipant, callManager]);

  const localParticipant = useMemo(() => {
    const localFp = callManager?.getParticipants().keys().next().value;
    return localFp ? participants.get(localFp) : null;
  }, [participants, callManager]);

  if (!isOpen) return null;

  if (isMinimized) {
    return (
      <GroupCallMinimizedView
        mainParticipant={mainParticipant}
        callDuration={callDuration}
        formatTime={formatTime}
        isVoiceCall={mode === 'voice'}
        activeFilter={activeFilter}
        getFilterStyle={getFilterStyle}
        onMaximize={onMaximize}
        t={t}
      />
    );
  }

  return (
    <div
      onClick={resetControlsTimeout}
      data-theme-preserve="dark"
      className="absolute inset-0 z-50 bg-[#08090d] text-white flex flex-col overflow-hidden select-none animate-in fade-in zoom-in-95 duration-300"
    >
      <div
        onClick={resetControlsTimeout}
        data-theme-preserve="dark"
        className="absolute inset-0 z-50 bg-[#08090d] text-white flex flex-col justify-between overflow-hidden select-none animate-in fade-in zoom-in-95 duration-300"
      >
        <GroupCallMinimizedView
          mainParticipant={mainParticipant}
          callDuration={callDuration}
          formatTime={formatTime}
          isVoiceCall={isVoiceCall}
          activeFilter={activeFilter}
          getFilterStyle={getFilterStyle}
          onMaximize={onMaximize}
          t={t}
        />

        <GroupCallTopBar
          onMinimize={onMinimize}
          hidesIp={false}
          callStatus={callStatus}
          callDuration={callDuration}
          formatTime={formatTime}
          qualityStats={null}
          isVoiceCall={isVoiceCall}
          participantsCount={participants.size}
          recording={recording}
          recordingElapsed={recordingElapsed}
          showControls={showControls}
          layout={layout}
          showParticipantList={showParticipantList}
          setShowParticipantList={setShowParticipantList}
          showSettings={showSettings}
          setShowSettings={setShowSettings}
          onMinimize={onMinimize}
          setLayout={setLayout}
          setShowSettings={setShowSettings}
          t={t}
        />

        <GroupCallControlsDock
          isVoiceCall={isVoiceCall}
          internalCameraOn={internalCameraOn}
          internalMicOn={internalMicOn}
          isSpeakerOn={isSpeakerOn}
          isScreenSharing={screenSharePreview}
          activeFilter={activeFilter}
          backgroundBlur={backgroundBlur}
          callStatus={callStatus}
          isHost={isHost}
          recording={recording}
          recordingBusy={recordingBusy}
          myHandRaised={myHandRaised}
          internalCameraOn={internalCameraOn}
          internalMicOn={internalMicOn}
          isSpeakerOn={isSpeakerOn}
          isScreenSharing={screenSharePreview}
          activeFilter={activeFilter}
          backgroundBlur={backgroundBlur}
          callStatus={callStatus}
          isHost={isHost}
          recording={recording}
          recordingBusy={recordingBusy}
          myHandRaised={myHandRaised}
          internalCameraOn={internalCameraOn}
          internalMicOn={internalMicOn}
          isSpeakerOn={isSpeakerOn}
          isScreenSharing={screenSharePreview}
          activeFilter={activeFilter}
          backgroundBlur={backgroundBlur}
          callStatus={callStatus}
          isHost={isHost}
          recording={recording}
          recordingBusy={recordingBusy}
          myHandRaised={myHandRaised}
          internalCameraOn={internalCameraOn}
          internalMicOn={internalMicOn}
          isSpeakerOn={isSpeakerOn}
          isScreenSharing={screenSharePreview}
          activeFilter={activeFilter}
          backgroundBlur={backgroundBlur}
          callStatus={callStatus}
          isHost={isHost}
          recording={recording}
          recordingBusy={recordingBusy}
          myHandRaised={myHandRaised}
          onToggleCamera={handleToggleCamera}
          onToggleMic={handleToggleMic}
          onToggleHand={handleToggleHand}
          onFlipCamera={handleFlipCamera}
          onToggleSpeaker={handleToggleSpeaker}
          onCycleFilter={handleCycleFilter}
          onCycleBackgroundBlur={handleCycleBackgroundBlur}
          onStartScreenShare={handleStartScreenShare}
          onStopScreenShare={handleStopScreenShare}
          onToggleRecording={handleToggleRecording}
          onHangUp={handleHangUp}
          onFlipCamera={handleFlipCamera}
          onToggleSpeaker={handleToggleSpeaker}
          onCycleFilter={handleCycleFilter}
          onCycleBackgroundBlur={handleCycleBackgroundBlur}
          onStartScreenShare={handleStartScreenShare}
          onStopScreenShare={handleStopScreenShare}
          onToggleRecording={handleToggleRecording}
          onHangUp={handleHangUp}
          onToggleHand={handleToggleHand}
          t={t}
        />

        <GroupCallParticipantList
          participants={participants}
          showParticipantList={showParticipantList}
          setShowParticipantList={setShowParticipantList}
          isHost={isHost}
          onParticipantClick={handleParticipantClick}
          callManager={callManager}
          t={t}
        />

        <GroupCallSettingsPanel
          showSettings={showSettings}
          setShowSettings={setShowSettings}
          cameraFacing={cameraFacing}
          t={t}
        />

        <GroupCallRecordingConsentModal
          showRecordingConsent={showRecordingConsent}
          setShowRecordingConsent={setShowRecordingConsent}
          recordingConsent={recordingConsent}
          setRecordingConsent={setRecordingConsent}
          recordingBusy={recordingBusy}
          recordingError={recordingError}
          onConfirmStartRecording={confirmStartRecording}
          t={t}
        />

        {expandedParticipant && mainParticipant && (
          <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center" onClick={() => setExpandedParticipant(null)}>
            <GroupCallParticipantVideo
              p={mainParticipant}
              isMain={true}
              size="main"
              getFilterStyle={getFilterStyle}
              getBackgroundBlurStyle={getBackgroundBlurStyle}
              activeFilter={activeFilter}
              backgroundBlur={backgroundBlur}
              expandedVideoRef={expandedVideoRef}
              audioLevels={audioLevels}
              t={t}
            />
            <button
              onClick={(e) => { e.stopPropagation(); setExpandedParticipant(null); }}
              aria-label="Close expanded"
              className="absolute top-4 right-4 w-12 h-12 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition"
            >
              <Maximize className="w-5 h-5" />
            </button>
          </div>
        )}

        <GroupCallRecordingConsentModal
          showRecordingConsent={showRecordingConsent}
          setShowRecordingConsent={setShowRecordingConsent}
          recordingConsent={recordingConsent}
          setRecordingConsent={setRecordingConsent}
          recordingBusy={recordingBusy}
          recordingError={recordingError}
          onConfirmStartRecording={confirmStartRecording}
          t={t}
        />
      </div>
    </div>
  );
};

export default GroupVideoCallOverlay;