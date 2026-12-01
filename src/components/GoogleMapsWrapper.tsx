/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const IS_DUMMY = API_KEY.includes('DUMMY');

export default function GoogleMapsWrapper({ children }: { children: React.ReactNode }) {
  if (!API_KEY || IS_DUMMY) {
    return <>{children}</>;
  }

  return (
    <APIProvider apiKey={API_KEY} version="weekly">
      {children}
    </APIProvider>
  );
}
