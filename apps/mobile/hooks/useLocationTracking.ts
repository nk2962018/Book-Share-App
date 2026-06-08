import { useEffect } from 'react';
import * as Location from 'expo-location';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://localhost:3000/api';

export const useLocationTracking = () => {
  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;

    const startTracking = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 10000, // 10 seconds
          distanceInterval: 10, // 10 meters
        },
        async (location) => {
          const { latitude, longitude } = location.coords;
          try {
            const token = await SecureStore.getItemAsync('token');
            if (token) {
              await axios.post(`${API_URL}/users/location`, 
                { latitude, longitude },
                { headers: { Authorization: `Bearer ${token}` } }
              );
            }
          } catch (error) {
            console.error('Failed to update location:', error);
          }
        }
      );
    };

    startTracking();

    return () => {
      if (subscription) subscription.remove();
    };
  }, []);
};
