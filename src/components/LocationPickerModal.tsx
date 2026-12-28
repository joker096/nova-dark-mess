import React, { useState } from 'react';
import { MapPin, Navigation, Radio, Clock, Search, Check } from 'lucide-react';
import { NovaModal } from '../lib/ui/NovaModal';
import { LocationData } from '../types/messenger';
import { useLanguage } from '../context/LanguageContext';

interface LocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendLocation: (location: LocationData) => void;
}

const PRESET_PLACES = [
  {
    title: "Harry's Bar & Bistro",
    address: '12 Khreshchatyk Street, Kyiv',
    latitude: 50.4501,
    longitude: 30.5234,
  },
  {
    title: 'Unit.City Innovation District',
    address: '3 Dorohozhytska St, Kyiv',
    latitude: 50.4682,
    longitude: 30.4623,
  },
  {
    title: 'Golden Gate Plaza',
    address: '40A Volodymyrska St, Kyiv',
    latitude: 50.4488,
    longitude: 30.5133,
  },
  {
    title: 'Bessarabska Market & Cafe',
    address: '2 Bessarabska Square, Kyiv',
    latitude: 50.4422,
    longitude: 30.5218,
  },
];

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  isOpen,
  onClose,
  onSendLocation,
}) => {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'place' | 'live'>('place');
  const [selectedPlace, setSelectedPlace] = useState(PRESET_PLACES[0]);
  const [customSearch, setCustomSearch] = useState('');
  const [liveDuration, setLiveDuration] = useState<'15m' | '1h' | '8h'>('1h');

  const filteredPlaces = PRESET_PLACES.filter(
    (p) =>
      p.title.toLowerCase().includes(customSearch.toLowerCase()) ||
      p.address.toLowerCase().includes(customSearch.toLowerCase())
  );

  const handleSend = () => {
    if (mode === 'live') {
      const durationMs =
        liveDuration === '15m'
          ? 15 * 60 * 1000
          : liveDuration === '1h'
          ? 60 * 60 * 1000
          : 8 * 60 * 60 * 1000;

      onSendLocation({
        latitude: selectedPlace.latitude,
        longitude: selectedPlace.longitude,
        title: t('location.liveLocationTitle', 'Live Location (GPS Broadcast)'),
        address: selectedPlace.address,
        isLive: true,
        liveUntil: Date.now() + durationMs,
        duration: liveDuration,
      });
    } else {
      onSendLocation({
        latitude: selectedPlace.latitude,
        longitude: selectedPlace.longitude,
        title: selectedPlace.title,
        address: selectedPlace.address,
        isLive: false,
      });
    }
    onClose();
  };

  return (
    <NovaModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('location.sendLocation', 'Send Location')}
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* Mode Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-[#10111a] rounded-2xl border border-[var(--fixed-white-5)]" role="group" aria-label={t('location.sendLocation', 'Send Location')}>
          <button
            type="button"
            data-testid="location-mode-place"
            aria-pressed={mode === 'place'}
            onClick={() => setMode('place')}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 px-2 py-2 rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] ${
              mode === 'place'
                ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--fixed-white-100)] shadow-md shadow-[var(--nova-accent-color,#881337)]/30'
                : 'text-[var(--fixed-white-60)] hover:text-[var(--fixed-white-100)]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>{t('location.currentOrPlace', 'Current Location & Places')}</span>
          </button>

          <button
            type="button"
            data-testid="location-mode-live"
            aria-pressed={mode === 'live'}
            onClick={() => setMode('live')}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 px-2 py-2 rounded-xl text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              mode === 'live'
                ? 'bg-emerald-500 text-[var(--fixed-white-100)] shadow-md shadow-emerald-500/30'
                : 'text-[var(--fixed-white-60)] hover:text-[var(--fixed-white-100)]'
            }`}
          >
            <Radio className="w-4 h-4 animate-pulse" />
            <span>{t('location.shareLive', 'Share Live Location')}</span>
          </button>
        </div>

        {/* Map Preview Graphic */}
        <div className="relative h-44 rounded-2xl overflow-hidden bg-[#151722] border border-[var(--fixed-white-10)] flex items-center justify-center">
          {/* Stylized Vector Grid Lines */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
          <svg className="absolute inset-0 w-full h-full opacity-30" xmlns="http://www.w3.org/2000/svg">
            <line x1="0" y1="40" x2="100%" y2="40" stroke="#9f1239" strokeWidth="2" strokeDasharray="4 4" />
            <line x1="0" y1="110" x2="100%" y2="110" stroke="var(--nova-accent-color)" strokeWidth="3" />
            <line x1="30%" y1="0" x2="30%" y2="100%" stroke="#9f1239" strokeWidth="2" strokeDasharray="4 4" />
            <line x1="75%" y1="0" x2="75%" y2="100%" stroke="#ffffff" strokeWidth="1.5" />
          </svg>

          {/* Glowing Beacon Marker in Center */}
          <div className="relative z-10 flex flex-col items-center">
            {mode === 'live' ? (
              <div className="relative flex items-center justify-center">
                <span className="absolute w-12 h-12 rounded-full bg-emerald-500/30 animate-ping" />
                <span className="absolute w-8 h-8 rounded-full bg-emerald-500/50 animate-pulse" />
                <div className="w-6 h-6 rounded-full bg-emerald-500 border-2 border-[var(--fixed-white-100)] flex items-center justify-center shadow-lg shadow-emerald-500/50">
                  <Radio className="w-3.5 h-3.5 text-[var(--fixed-white-100)]" />
                </div>
              </div>
            ) : (
              <div className="relative flex flex-col items-center animate-bounce">
                <div className="w-8 h-8 rounded-full bg-[var(--nova-accent-color,#881337)] border-2 border-[var(--fixed-white-100)] flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color,#881337)]/60">
                  <MapPin className="w-4 h-4 text-[var(--fixed-white-100)]" />
                </div>
                <div className="w-2 h-2 rounded-full bg-[var(--nova-accent-color,#881337)] mt-0.5" />
              </div>
            )}

            <div className="mt-2 px-3 py-1 rounded-full bg-[#10111a]/95 border border-[var(--fixed-white-20)] backdrop-blur-md shadow-xl text-center">
              <p className="text-xs font-semibold text-[var(--fixed-white-100)] truncate max-w-[200px]">
                {mode === 'live' ? 'Broadcasting live location' : selectedPlace.title}
              </p>
              <p className="text-[10px] text-[var(--fixed-white-50)]">{selectedPlace.address}</p>
            </div>
          </div>
        </div>

        {/* Live Duration Selector */}
        {mode === 'live' ? (
          <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
              <Clock className="w-4 h-4" />
              <span>{t('location.shareDuration', 'Share live location for:')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: '15m', label: '15 minutes' },
                { id: '1h', label: '1 hour' },
                { id: '8h', label: '8 hours' },
              ].map((dur) => (
                <button
                  key={dur.id}
                  type="button"
                  onClick={() => setLiveDuration(dur.id as '15m' | '1h' | '8h')}
                  data-testid={`location-duration-${dur.id}`}
                  aria-pressed={liveDuration === dur.id}
                  className={`min-h-11 min-w-11 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    liveDuration === dur.id
                      ? 'border-emerald-400 bg-emerald-500 text-[var(--fixed-white-100)] shadow-md'
                      : 'border-[var(--fixed-white-10)] bg-[var(--fixed-white-5)] text-[var(--fixed-white-70)] hover:text-[var(--fixed-white-100)] hover:bg-[var(--fixed-white-10)]'
                  }`}
                >
                  {dur.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-emerald-300/70 pt-1">
              {t(
                'location.liveSecurityNote',
                'Participants in this chat will be able to see your real-time GPS coordinates until the timer expires.'
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Search Input */}
            <div className="flex min-h-11 items-center gap-2 bg-[var(--nova-surface-raised)] px-3 py-1 rounded-xl border border-[var(--fixed-white-10)]">
              <Search className="w-4 h-4 text-[var(--fixed-white-40)]" />
              <input
                type="text"
                data-testid="location-search"
                value={customSearch}
                onChange={(e) => setCustomSearch(e.target.value)}
                placeholder={t('location.searchNearby', 'Search nearby places...')}
                className="w-full min-h-11 bg-transparent text-xs text-[var(--fixed-white-100)] placeholder-[var(--fixed-white-30)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              />
            </div>

            {/* Places List */}
            <div className="max-h-40 overflow-y-auto no-scrollbar space-y-1.5">
              {filteredPlaces.map((place, idx) => {
                const isSelected = selectedPlace.title === place.title;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedPlace(place)}
                    data-testid={`location-place-${idx}`}
                    aria-pressed={isSelected}
                    className={`w-full min-h-11 flex items-center justify-between p-2.5 rounded-xl border transition text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] ${
                      isSelected
                        ? 'border-[var(--nova-accent-color,#881337)]/70 bg-[var(--nova-accent-color,#881337)]/15 text-[var(--fixed-white-100)]'
                        : 'border-[var(--fixed-white-5)] bg-[var(--fixed-white-5)] hover:bg-[var(--fixed-white-10)] text-[var(--fixed-white-80)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--fixed-white-100)]'
                            : 'bg-[var(--fixed-white-10)] text-[var(--fixed-white-60)]'
                        }`}
                      >
                        <Navigation className="w-3.5 h-3.5" />
                      </span>
                      <span className="flex min-w-0 flex-col text-left">
                        <span className="text-xs font-semibold text-[var(--fixed-white-100)] truncate">{place.title}</span>
                        <span className="text-[10px] text-[var(--fixed-white-50)] truncate">{place.address}</span>
                      </span>
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-[var(--nova-accent-color,#881337)] stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Modal Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--fixed-white-10)]">
          <button
            type="button"
            onClick={onClose}
            data-testid="location-cancel"
            className="min-h-11 min-w-11 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--fixed-white-5)] hover:bg-[var(--fixed-white-10)] border border-[var(--fixed-white-10)] text-[var(--fixed-white-70)] hover:text-[var(--fixed-white-100)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
          >
            {t('common.cancel', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={handleSend}
            data-testid="location-send"
            className={`flex min-h-11 min-w-11 items-center px-4 py-2 rounded-xl text-xs font-semibold text-[var(--fixed-white-100)] shadow-md transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] ${
              mode === 'live'
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-[var(--nova-accent-color,#881337)] hover:brightness-110'
            }`}
          >
            <MapPin className="w-4 h-4 mr-1.5" />
            {mode === 'live'
              ? t('location.sendLiveButton', 'Start Sharing Live')
              : t('location.sendLocationButton', 'Send This Location')}
          </button>
        </div>
      </div>
    </NovaModal>
  );
};
