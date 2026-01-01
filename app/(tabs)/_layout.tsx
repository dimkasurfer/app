import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router';
import React from 'react';
import { Dimensions, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const { width } = Dimensions.get('window');
// Отступы по 20 с каждой стороны = 40
const TAB_BAR_WIDTH = width - 40; 
// 4 иконки
const TAB_WIDTH = TAB_BAR_WIDTH / 4; 

// ИСПРАВЛЕНИЕ 1: Добавили ": any", чтобы TypeScript не ругался на типы
function CustomTabBar({ state, descriptors, navigation }: any) {
  
  const translateX = useSharedValue(0);

  // Обновляем положение капли
  React.useEffect(() => {
    translateX.value = withSpring(state.index * TAB_WIDTH, {
      damping: 15,
      stiffness: 150,
    });
  }, [state.index]);

  const animatedIndicatorStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: translateX.value }],
    };
  });

  return (
    <View style={styles.tabBarContainer}>
      {/* Стекло */}
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />

      {/* Глянец (Блик) */}
      <LinearGradient
        colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0)']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.5 }}
      />

      {/* Ездящая капля */}
      <Animated.View
        style={[
          styles.activeIndicator,
          animatedIndicatorStyle,
        ]}
      >
        <LinearGradient
          colors={['#DC9F59', '#B87E3A']}
          style={{ flex: 1, borderRadius: 25 }}
        />
      </Animated.View>

      {/* Иконки */}
      <View style={{ flexDirection: 'row' }}>
        {state.routes.map((route: any, index: any) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          // ИСПРАВЛЕНИЕ 2: Объявили переменную как "any", чтобы он не проверял названия иконок слишком строго
          let iconName: any;
          
          if (route.name === 'index') iconName = isFocused ? 'search' : 'search-outline';
          else if (route.name === 'study') iconName = isFocused ? 'book' : 'book-outline';
          else if (route.name === 'travel') iconName = isFocused ? 'airplane' : 'airplane-outline';
          else if (route.name === 'profile') iconName = isFocused ? 'person' : 'person-outline';

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              style={styles.tabItem}
            >
              <Ionicons 
                name={iconName} 
                size={26} 
                color={isFocused ? '#1e1e1e' : '#8E8E93'} 
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="study" />
      <Tabs.Screen name="travel" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    height: 70,
    borderRadius: 35,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 5,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 70,
  },
  activeIndicator: {
    position: 'absolute',
    width: TAB_WIDTH,
    height: '100%',
    padding: 12, // Отступ, чтобы капля была чуть меньше высоты меню
    top: 0,
    left: 0,
  },
});