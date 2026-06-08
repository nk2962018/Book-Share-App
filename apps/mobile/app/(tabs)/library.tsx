import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Modal, TextInput, Switch, Alert } from 'react-native';
import { Plus, Book as BookIcon } from 'lucide-react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://localhost:3000/api';

export default function LibraryScreen() {
  const [books, setBooks] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newBook, setNewBook] = useState({ title: '', author: '', visibility: 'PUBLIC' });

  useEffect(() => {
    fetchMyBooks();
  }, []);

  const fetchMyBooks = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      const userStr = await SecureStore.getItemAsync('user'); // Assuming we store user info
      const userId = userStr ? JSON.parse(userStr).id : null;
      
      const response = await axios.get(`${API_URL}/books?userId=${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBooks(response.data);
    } catch (error) {
      console.error('Error fetching my books:', error);
    }
  };

  const handleAddBook = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      await axios.post(`${API_URL}/books`, newBook, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setModalVisible(false);
      setNewBook({ title: '', author: '', visibility: 'PUBLIC' });
      fetchMyBooks();
    } catch (error) {
      Alert.alert('Error', 'Failed to add book');
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={books}
        keyExtractor={(item: any) => item.id}
        renderItem={({ item }) => (
          <View style={styles.bookItem}>
            <BookIcon size={24} color="#3b82f6" />
            <View style={styles.bookInfo}>
              <Text style={styles.bookTitle}>{item.title}</Text>
              <Text style={styles.bookAuthor}>{item.author}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: item.visibility === 'PUBLIC' ? '#dcfce7' : '#fee2e2' }]}>
              <Text style={{ color: item.visibility === 'PUBLIC' ? '#166534' : '#991b1b', fontSize: 12 }}>
                {item.visibility}
              </Text>
            </View>
          </View>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Plus color="#fff" size={32} />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide">
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Add New Book</Text>
          <TextInput
            style={styles.input}
            placeholder="Title"
            value={newBook.title}
            onChangeText={(text) => setNewBook({ ...newBook, title: text })}
          />
          <TextInput
            style={styles.input}
            placeholder="Author"
            value={newBook.author}
            onChangeText={(text) => setNewBook({ ...newBook, author: text })}
          />
          <View style={styles.switchContainer}>
            <Text>Public Visibility</Text>
            <Switch
              value={newBook.visibility === 'PUBLIC'}
              onValueChange={(val) => setNewBook({ ...newBook, visibility: val ? 'PUBLIC' : 'PRIVATE' })}
            />
          </View>
          <TouchableOpacity style={styles.saveButton} onPress={handleAddBook}>
            <Text style={styles.saveButtonText}>Save Book</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={() => setModalVisible(false)}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  bookItem: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  bookInfo: { flex: 1, marginLeft: 15 },
  bookTitle: { fontSize: 16, fontWeight: '600' },
  bookAuthor: { fontSize: 14, color: '#6b7280' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  fab: { position: 'absolute', right: 20, bottom: 20, backgroundColor: '#3b82f6', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  modalContainer: { flex: 1, padding: 20, justifyContent: 'center' },
  modalTitle: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 15, borderRadius: 8, marginBottom: 15 },
  switchContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  saveButton: { backgroundColor: '#3b82f6', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 10 },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  cancelButton: { padding: 15, alignItems: 'center' },
  cancelButtonText: { color: '#ef4444', fontSize: 16 },
});
