
import { useEffect } from 'react';
import { User, TrackingFrequency } from '../types';

export const useGPS = (
  currentUser: User | null,
  trackingFrequency: TrackingFrequency,
  updateUserLocation: (userId: string, location: { x: number; y: number }) => void
) => {
  useEffect(() => {
     if (trackingFrequency === 'PAUSED' || trackingFrequency === 'OFF' || !currentUser || !currentUser.isOnline) return;

     if (!navigator.geolocation) {
        console.error("Geolocation not supported");
        return;
     }

     let lastUpdate = 0;
     const minInterval = trackingFrequency === 'REALTIME' ? 5000 : 
                         trackingFrequency === '30S' ? 30000 : 
                         trackingFrequency === '1M' ? 60000 : 300000;

     const watchId = navigator.geolocation.watchPosition(
        (position) => {
           const now = Date.now();
           if (now - lastUpdate > minInterval) {
              const { latitude, longitude } = position.coords;
              updateUserLocation(currentUser.id, { x: latitude, y: longitude });
              lastUpdate = now;
           }
        },
        (error) => {
           console.error("GPS Error:", error);
        },
        {
           enableHighAccuracy: true,
           timeout: 10000,
           maximumAge: 0
        }
     );

     return () => navigator.geolocation.clearWatch(watchId);
  }, [trackingFrequency, currentUser]);
};
