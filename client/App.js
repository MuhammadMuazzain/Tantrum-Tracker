// client/App.js
import React, { useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator'; // Ensure this path is correct
import { StatusBar } from 'expo-status-bar';
import { useFonts, Lora_400Regular, Lora_400Regular_Italic } from '@expo-google-fonts/lora';
import { Lato_400Regular, Lato_700Bold } from '@expo-google-fonts/lato';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';

const linking = {
  prefixes: ['tantrumtracker://'],
  config: {
    screens: {
      Reflection: 'reflection/:tantrumEventId',
      Home: 'home',
      Record: 'record',
      Insights: 'insights',
    },
  },
};

export default function App() {
  const navRef = useRef(null);
  let [fontsLoaded] = useFonts({
    'Lora-Regular': Lora_400Regular,
    'Lora-Italic': Lora_400Regular_Italic,
    'Lato-Regular': Lato_400Regular,
    'Lato-Bold': Lato_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
      {/* Replace LottieView with ActivityIndicator */}
      <ActivityIndicator size="large" color="#4A90D9" />
      <Text style={styles.loadingText}>Loading...</Text>
   </View>
    );
  }

  useEffect(() => {
    let messaging;
    try {
      // In Expo Go this may not be available; in dev builds it will be.
      // eslint-disable-next-line global-require
      messaging = require('@react-native-firebase/messaging').default;
    } catch {
      return;
    }

    const unsubOpen = messaging().onNotificationOpenedApp((remoteMessage) => {
      const eventId = remoteMessage?.data?.eventId;
      if (eventId && navRef.current) navRef.current.navigate('Reflection', { tantrumEventId: eventId });
    });

    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        const eventId = remoteMessage?.data?.eventId;
        if (eventId && navRef.current) navRef.current.navigate('Reflection', { tantrumEventId: eventId });
      })
      .catch(() => {});

    return () => {
      try {
        unsubOpen();
      } catch {}
    };
  }, []);

  return (
    <NavigationContainer ref={navRef} linking={linking}>
      <StatusBar style="light" />
      <AppNavigator />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
  },
  loadingText: { marginTop: 10, color: '#0F172A' }
});