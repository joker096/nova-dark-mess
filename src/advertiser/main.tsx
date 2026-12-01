import React from 'react';
import { createRoot } from 'react-dom/client';
import { AdvertiserCabinet } from './AdvertiserCabinet';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n';
import '../index.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nextProvider i18n={i18n}>
      <AdvertiserCabinet />
    </I18nextProvider>
  </React.StrictMode>
);