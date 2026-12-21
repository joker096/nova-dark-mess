import React from 'react';
import { MoviesCatalogScreen } from '../features/movies/MoviesCatalogScreen';

export interface MoviesScreenProps {
  onBack?: () => void;
  active?: boolean;
}

/** Backwards-compatible app entry point backed by the live TMDB catalogue. */
export const MoviesScreen: React.FC<MoviesScreenProps> = ({ onBack, active = true }) => (
  <MoviesCatalogScreen onBack={onBack ?? (() => undefined)} active={active} />
);
