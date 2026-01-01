import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import dictionaryData from '../../dictionary.json'; // Твой файл

// --- ТИПЫ ---
interface DictionaryItem {
  id: string;
  arabic: string;
  root: string;
  russian: string;
}

const typedDictionaryData = dictionaryData as DictionaryItem[];

export default function SearchScreen() {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<DictionaryItem[]>([]);
  const [selectedWord, setSelectedWord] = useState<DictionaryItem | null>(null); // Для модального окна

  // Инициализация (показываем чуть-чуть слов сразу)
  useEffect(() => {
    setResults(typedDictionaryData.slice(0, 30));
  }, []);

  // --- УМНЫЙ ПОИСК И СОРТИРОВКА ---
  const handleSearch = (text: string) => {
    setSearch(text);
    if (text.length > 1) {
      const lowerText = text.toLowerCase();
      
      // 1. Фильтрация
      const filtered = typedDictionaryData.filter((item: any) => {
        const ar = item.arabic || "";
        const ru = item.russian || "";
        return ar.includes(text) || ru.toLowerCase().includes(lowerText);
      });

      // 2. Сортировка (Имитация частотности)
      // Сначала точные совпадения, потом слова, которые начинаются с запроса, потом просто содержат
      const sorted = filtered.sort((a: any, b: any) => {
        const arA = a.arabic;
        const arB = b.arabic;
        
        // Точное совпадение - наверх
        if (arA === text) return -1;
        if (arB === text) return 1;
        
        // Начинается с запроса - выше
        if (arA.startsWith(text) && !arB.startsWith(text)) return -1;
        if (arB.startsWith(text) && !arA.startsWith(text)) return 1;

        // Короткие слова обычно популярнее длинных
        return arA.length - arB.length;
      });

      setResults(sorted.slice(0, 50));
    } else {
      setResults(typedDictionaryData.slice(0, 30));
    }
  };

  // --- ДОБАВЛЕНИЕ В БИБЛИОТЕКУ ---
  const addToLibrary = async (word: DictionaryItem) => {
    try {
      // 1. Получаем текущий список
      const existingJson = await AsyncStorage.getItem('my_vocabulary');
      let library = existingJson ? JSON.parse(existingJson) : [];

      // 2. Проверяем дубликаты
      if (library.some((item: any) => item.id === word.id)) {
        Alert.alert("Уже есть", "Это слово уже в вашем словаре");
        return;
      }

      // 3. Добавляем и сохраняем
      library.unshift(word); // Добавляем в начало
      await AsyncStorage.setItem('my_vocabulary', JSON.stringify(library));
      Alert.alert("Успех", "Слово добавлено в библиотеку!");
    } catch (e) {
      console.error(e);
    }
  };

  // --- ПАРСЕР ТЕКСТА БАРАНОВА (Красота) ---
  // Превращает скучный текст "I; писал; мн. писатели" в красивые блоки
  const renderRichText = (text: string) => {
    if (!text) return null;
    
    // Разбиваем по точке с запятой, так как в JSON Баранова это разделитель смыслов
    const parts = text.split(';'); 

    return parts.map((part, index) => {
      let style = styles.defText; // Обычный текст
      let cleanPart = part.trim();

      // Определение пород (I, II, X...)
      if (/^[IVX]+$/.test(cleanPart)) {
        return (
          <View key={index} style={styles.badgeContainer}>
            <Text style={styles.formBadge}>Порода {cleanPart}</Text>
          </View>
        );
      }

      // Определение грамматики (мн., ж.р.)
      if (cleanPart.includes('мн.') || cleanPart.includes('ж.')) {
        return <Text key={index} style={styles.grammarText}>{cleanPart} </Text>;
      }

      // Арабские вставки внутри русского текста
      const containsArabic = /[\u0600-\u06FF]/.test(cleanPart);
      
      return (
        <Text key={index} style={containsArabic ? styles.arabicInText : styles.defText}>
          {index > 0 && !containsArabic ? " • " : ""}{cleanPart}
        </Text>
      );
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Баранов</Text>
      </View>

      {/* SEARCH */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#8E8E93" style={{marginRight: 8}} />
          <TextInput
            style={styles.input}
            placeholder="Поиск слова..."
            placeholderTextColor="#8E8E93"
            value={search}
            onChangeText={handleSearch}
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Ionicons name="close-circle" size={20} color="#8E8E93" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* LIST */}
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.card} 
            activeOpacity={0.7}
            onPress={() => setSelectedWord(item)} // Открываем подробности
          >
            <View style={styles.cardTop}>
              {/* Арабское слово */}
              <Text style={styles.arabicWord}>{item.arabic}</Text>
              
              {/* Кнопка Добавить (+) */}
              <TouchableOpacity onPress={() => addToLibrary(item)} style={styles.addBtn}>
                <Ionicons name="add" size={24} color="#DC9F59" />
              </TouchableOpacity>
            </View>
            
            {/* Краткий перевод (обрезанный) */}
            <Text style={styles.translationPreview} numberOfLines={2}>
              {item.russian.replace(/;/g, ' ')}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* MODAL (ПОДРОБНАЯ КАРТОЧКА) */}
      <Modal
        visible={!!selectedWord}
        animationType="slide"
        presentationStyle="pageSheet" // На iOS это выглядит как карточка
        onRequestClose={() => setSelectedWord(null)}
      >
        {selectedWord && (
          <View style={styles.modalContainer}>
            {/* Шапка модалки */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedWord(null)} style={styles.closeBtn}>
                <Text style={styles.closeText}>Закрыть</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => addToLibrary(selectedWord)} style={styles.modalAddBtn}>
                <Text style={styles.modalAddText}>+ В словарь</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent}>
              <Text style={styles.modalArabic}>{selectedWord.arabic}</Text>
              
              <View style={styles.separator} />
              
              <Text style={styles.sectionTitle}>Значения и формы:</Text>
              <View style={styles.meaningsContainer}>
                {renderRichText(selectedWord.russian)}
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  header: {
    paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 40 : 10, paddingBottom: 10,
  },
  headerTitle: { fontSize: 34, fontWeight: '800', color: '#000' },
  searchWrapper: { paddingHorizontal: 16, paddingBottom: 15 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#E3E3E8',
    paddingHorizontal: 12, height: 45, borderRadius: 12,
  },
  input: { flex: 1, fontSize: 17, color: '#000', height: '100%', textAlign: 'right' }, // Арабский удобнее справа налево, но для поиска можно оставить слева
  
  // Карточка в списке
  card: {
    backgroundColor: '#fff', padding: 16, marginHorizontal: 16, marginBottom: 12,
    borderRadius: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  arabicWord: { fontSize: 32, fontWeight: 'bold', color: '#000', fontFamily: Platform.OS === 'ios' ? 'Geeza Pro' : 'serif' },
  addBtn: { backgroundColor: '#F2F2F7', borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  translationPreview: { fontSize: 15, color: '#8E8E93' },

  // Стили парсера текста
  badgeContainer: { marginTop: 10, marginBottom: 4, width: '100%' },
  formBadge: { color: '#DC9F59', fontWeight: 'bold', fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 },
  grammarText: { color: '#8E8E93', fontStyle: 'italic', fontSize: 14 },
  arabicInText: { fontSize: 20, fontWeight: 'bold', marginHorizontal: 4 },
  defText: { fontSize: 18, color: '#333', lineHeight: 26 },

  // Модальное окно
  modalContainer: { flex: 1, backgroundColor: '#fff' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: '#eee' },
  closeBtn: { padding: 10 },
  closeText: { fontSize: 17, color: '#007AFF' },
  modalAddBtn: { backgroundColor: '#DC9F59', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  modalAddText: { color: '#fff', fontWeight: '600' },
  modalContent: { padding: 24, paddingBottom: 50 },
  modalArabic: { fontSize: 48, fontWeight: 'bold', textAlign: 'center', marginVertical: 20 },
  separator: { height: 1, backgroundColor: '#eee', width: '100%', marginBottom: 20 },
  sectionTitle: { fontSize: 14, color: '#8E8E93', marginBottom: 10, textTransform: 'uppercase' },
  meaningsContainer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } // Чтобы текст тек красиво
});