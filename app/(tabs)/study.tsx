import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.7; // Ширина карточки в карусели
const CARD_SPACING = 20;

export default function StudyScreen() {
  const [allWords, setAllWords] = useState<any[]>([]);
  const [folders, setFolders] = useState<{id: string, name: string, wordIds: string[]}[]>([
    { id: 'all', name: 'Все слова', wordIds: [] } // Базовая папка
  ]);
  
  // Для создания папки
  const [isModalVisible, setModalVisible] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // --- ЗАГРУЗКА ДАННЫХ ---
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      // 1. Грузим слова
      const jsonWords = await AsyncStorage.getItem('my_vocabulary');
      const words = jsonWords ? JSON.parse(jsonWords) : [];
      setAllWords(words);

      // 2. Грузим папки (если их нет, создаем дефолтную)
      const jsonFolders = await AsyncStorage.getItem('my_folders');
      if (jsonFolders) {
        setFolders(JSON.parse(jsonFolders));
      } else {
        // Если папок нет, создаем "Все слова" и сохраняем
        const defaultFolders = [{ id: 'all', name: 'Все слова', wordIds: words.map((w:any) => w.id) }];
        setFolders(defaultFolders);
        await AsyncStorage.setItem('my_folders', JSON.stringify(defaultFolders));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const createFolder = async () => {
    if (!newFolderName.trim()) return;
    
    const newFolder = {
      id: Date.now().toString(),
      name: newFolderName,
      wordIds: [] // Пока пустая
    };
    
    const updatedFolders = [...folders, newFolder];
    setFolders(updatedFolders);
    await AsyncStorage.setItem('my_folders', JSON.stringify(updatedFolders));
    
    setNewFolderName('');
    setModalVisible(false);
  };

  // --- ФУНКЦИЯ ЗАПУСКА РЕЖИМА QUIZLET (Пока заглушка) ---
  const startQuizletMode = (folderId: string) => {
    Alert.alert("Запуск обучения", "Здесь откроется свайп-режим Quizlet для папки: " + folderId);
    // В СЛЕДУЮЩЕМ ШАГЕ МЫ ПОДКЛЮЧИМ СЮДА АНИМАЦИЮ
  };

  // Рендер одной карточки в верхней карусели
  const renderRecentCard = ({ item }: { item: any }) => (
    <TouchableOpacity 
      activeOpacity={0.9} 
      style={styles.recentCard}
      onPress={() => startQuizletMode('all')}
    >
      <LinearGradient
        colors={['#ffffff', '#f8f8f8']}
        style={styles.recentCardGradient}
      >
        <View style={styles.recentHeader}>
          <View style={styles.recentBadge}>
            <Text style={styles.recentBadgeText}>НОВОЕ</Text>
          </View>
          <Ionicons name="sparkles" size={16} color="#DC9F59" />
        </View>
        
        <View style={styles.recentContent}>
          <Text style={styles.recentArabic}>{item.arabic}</Text>
          <Text style={styles.recentRussian} numberOfLines={1}>
            {item.russian ? item.russian.split(';')[0] : ''}
          </Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* ЗАГОЛОВОК */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Обучение</Text>
          <Text style={styles.subTitle}>Твой прогресс и материалы</Text>
        </View>

        {/* 1. ЭКОСИСТЕМА: ПОСЛЕДНИЕ ДОБАВЛЕННЫЕ (Карусель) */}
        {allWords.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Недавно добавленные</Text>
            <FlatList
              data={allWords.slice(0, 5)} // Берем последние 5
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={CARD_WIDTH + CARD_SPACING}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: 20 }}
              keyExtractor={(item) => item.id}
              renderItem={renderRecentCard}
            />
          </View>
        )}

        {/* 2. ЭКОСИСТЕМА: ПАПКИ (СЕТЫ) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Твои наборы</Text>
            <TouchableOpacity onPress={() => setModalVisible(true)}>
              <Text style={styles.createText}>+ Создать</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.foldersGrid}>
            {folders.map((folder, index) => {
              // Считаем сколько слов в папке (если "all" - то все)
              const count = folder.id === 'all' ? allWords.length : folder.wordIds.length;
              
              return (
                <TouchableOpacity 
                  key={folder.id} 
                  style={styles.folderCard}
                  onPress={() => startQuizletMode(folder.id)}
                >
                  <View style={styles.folderIcon}>
                    <Ionicons 
                      name={folder.id === 'all' ? "documents" : "folder-open"} 
                      size={28} 
                      color="#DC9F59" 
                    />
                  </View>
                  <Text style={styles.folderName} numberOfLines={1}>{folder.name}</Text>
                  <Text style={styles.folderCount}>{count} терминов</Text>
                  
                  {/* Кнопка Play (быстрый старт) */}
                  <View style={styles.playMiniBtn}>
                    <Ionicons name="play" size={14} color="#fff" />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* МОДАЛКА СОЗДАНИЯ ПАПКИ */}
      <Modal visible={isModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Новая папка</Text>
            <TextInput 
              style={styles.input} 
              placeholder="Например: Глаголы, Еда..." 
              autoFocus
              value={newFolderName}
              onChangeText={setNewFolderName}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
                <Text style={{color: '#666'}}>Отмена</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={createFolder} style={styles.createBtn}>
                <Text style={{color: '#fff', fontWeight: 'bold'}}>Создать</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  header: { paddingHorizontal: 20, paddingTop: 40, paddingBottom: 10 },
  headerTitle: { fontSize: 34, fontWeight: '800', color: '#000' },
  subTitle: { color: '#8E8E93', fontSize: 16, marginTop: 4 },
  
  section: { marginTop: 25 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 15 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#000', marginLeft: 20, marginBottom: 15 },
  createText: { color: '#DC9F59', fontSize: 16, fontWeight: '600' },

  // Карточки карусели
  recentCard: {
    width: CARD_WIDTH,
    height: 160,
    marginRight: CARD_SPACING,
    borderRadius: 20,
    shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 6,
  },
  recentCardGradient: { flex: 1, borderRadius: 20, padding: 20, justifyContent: 'space-between' },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  recentBadge: { backgroundColor: 'rgba(220, 159, 89, 0.15)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  recentBadgeText: { color: '#DC9F59', fontSize: 10, fontWeight: 'bold' },
  recentContent: { alignItems: 'center' },
  recentArabic: { fontSize: 32, fontWeight: 'bold', marginBottom: 8 },
  recentRussian: { fontSize: 16, color: '#666' },

  // Сетка папок
  foldersGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 15 },
  folderCard: {
    width: (width - 55) / 2, // Две колонки
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    margin: 6,
    height: 140,
    justifyContent: 'space-between',
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  folderIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#FFF5E5', alignItems: 'center', justifyContent: 'center' },
  folderName: { fontSize: 17, fontWeight: '600', color: '#000', marginTop: 10 },
  folderCount: { fontSize: 13, color: '#8E8E93' },
  playMiniBtn: { position: 'absolute', bottom: 15, right: 15, width: 30, height: 30, borderRadius: 15, backgroundColor: '#DC9F59', alignItems: 'center', justifyContent: 'center' },

  // Модалка
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '80%', backgroundColor: '#fff', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  input: { backgroundColor: '#F2F2F7', padding: 12, borderRadius: 10, fontSize: 16, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  cancelBtn: { padding: 10 },
  createBtn: { backgroundColor: '#DC9F59', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
});