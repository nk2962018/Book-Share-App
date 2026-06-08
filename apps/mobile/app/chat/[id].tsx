import React, { useEffect, useState, useRef } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Send, Ban } from 'lucide-react-native';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Pusher from 'pusher-js/react-native';

const API_URL = 'http://localhost:3000/api';

export default function ChatScreen() {
  const { id } = useLocalSearchParams();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const pusherRef = useRef<Pusher | null>(null);

  useEffect(() => {
    init();
    return () => {
      if (pusherRef.current) pusherRef.current.disconnect();
    };
  }, []);

  const init = async () => {
    const userStr = await SecureStore.getItemAsync('user');
    const uId = userStr ? JSON.parse(userStr).id : null;
    setUserId(uId);
    
    fetchMessages();
    setupPusher(uId);
  };

  const setupPusher = (uId: string) => {
    pusherRef.current = new Pusher('your-pusher-key', { cluster: 'your-cluster' });
    const channel = pusherRef.current.subscribe(`chat-${uId}`);
    channel.bind('new-message', (data: any) => {
      if (data.senderId === id || data.receiverId === id) {
        setMessages(prev => [...prev, data]);
      }
    });
  };

  const fetchMessages = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      const response = await axios.get(`${API_URL}/chat?otherUserId=${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;
    try {
      const token = await SecureStore.getItemAsync('token');
      await axios.post(`${API_URL}/chat`, { receiverId: id, content: inputText }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInputText('');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to send message');
    }
  };

  const handleBlock = async () => {
    Alert.alert('Block User', 'Are you sure you want to block this user?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: async () => {
        try {
          const token = await SecureStore.getItemAsync('token');
          await axios.post(`${API_URL}/users/block`, { targetUserId: id }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          Alert.alert('Success', 'User blocked.');
        } catch (error) {
          Alert.alert('Error', 'Failed to block user.');
        }
      }},
    ]);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={100}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Conversation</Text>
        <TouchableOpacity onPress={handleBlock}><Ban size={20} color="#ef4444" /></TouchableOpacity>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item: any) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.messageBubble, item.senderId === userId ? styles.myMessage : styles.theirMessage]}>
            <Text style={[styles.messageText, item.senderId === userId ? styles.myMessageText : styles.theirMessageText]}>
              {item.content}
            </Text>
          </View>
        )}
        contentContainerStyle={{ padding: 15 }}
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={inputText}
          onChangeText={setInputText}
          multiline
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Send size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  messageBubble: { maxWidth: '80%', padding: 12, borderRadius: 18, marginBottom: 10 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#3b82f6', borderBottomRightRadius: 2 },
  theirMessage: { alignSelf: 'flex-start', backgroundColor: '#e5e7eb', borderBottomLeftRadius: 2 },
  messageText: { fontSize: 16 },
  myMessageText: { color: '#fff' },
  theirMessageText: { color: '#1f2937' },
  inputContainer: { flexDirection: 'row', padding: 15, backgroundColor: '#fff', alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#f3f4f6', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, marginRight: 10, maxHeight: 100 },
  sendButton: { backgroundColor: '#3b82f6', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
});
