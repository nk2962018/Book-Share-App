import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Navigation } from 'lucide-react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';

const API_URL = 'http://localhost:3000/api';

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams();
  const [transaction, setTransaction] = useState<any>(null);
  const [myLocation, setMyLocation] = useState<any>(null);
  const [distance, setDistance] = useState<number | null>(null);

  useEffect(() => {
    fetchTransaction();
    const interval = setInterval(fetchTransaction, 15000); // Update other user's location every 15s
    
    Location.watchPositionAsync({ accuracy: Location.Accuracy.High }, (loc) => {
      setMyLocation(loc.coords);
    });

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (myLocation && transaction) {
      const otherUser = transaction.role === 'borrower' ? transaction.lender : transaction.borrower;
      if (otherUser.latitude && otherUser.longitude) {
        const d = getDistance(myLocation.latitude, myLocation.longitude, otherUser.latitude, otherUser.longitude);
        setDistance(d);
      }
    }
  }, [myLocation, transaction]);

  const fetchTransaction = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      const response = await axios.get(`${API_URL}/transactions/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransaction(response.data);
    } catch (error) {
      console.error('Error fetching transaction:', error);
    }
  };

  if (!transaction) return <View style={styles.centered}><Text>Loading...</Text></View>;

  const otherUser = transaction.role === 'borrower' ? transaction.lender : transaction.borrower;

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: myLocation?.latitude || 37.78825,
          longitude: myLocation?.longitude || -122.4324,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {myLocation && <Marker coordinate={myLocation} title="Me" pinColor="blue" />}
        {otherUser.latitude && otherUser.longitude && (
          <Marker coordinate={{ latitude: otherUser.latitude, longitude: otherUser.longitude }} title={otherUser.name} />
        )}
      </MapView>

      <View style={styles.infoCard}>
        <Text style={styles.bookTitle}>{transaction.book.title}</Text>
        <Text style={styles.status}>Status: {transaction.status}</Text>
        {distance !== null && (
          <View style={styles.distanceContainer}>
            <Navigation size={20} color="#3b82f6" />
            <Text style={styles.distanceText}>Distance: {distance.toFixed(2)} km</Text>
          </View>
        )}
        <TouchableOpacity style={styles.chatButton} onPress={() => {}}>
          <Text style={styles.chatButtonText}>Chat with {otherUser.name}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: Dimensions.get('window').width, height: Dimensions.get('window').height * 0.6 },
  infoCard: { flex: 1, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, marginTop: -20, elevation: 10 },
  bookTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 5 },
  status: { fontSize: 16, color: '#6b7280', marginBottom: 15 },
  distanceContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  distanceText: { marginLeft: 10, fontSize: 18, fontWeight: '600', color: '#3b82f6' },
  chatButton: { backgroundColor: '#3b82f6', padding: 15, borderRadius: 10, alignItems: 'center' },
  chatButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
