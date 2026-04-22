// client/src/navigation/AppNavigator.js
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../screens/HomeScreen';
import RecordScreen from '../screens/RecordScreen';
import InsightsScreen from '../screens/InsightsScreen';
import ReflectionScreen from '../screens/ReflectionScreen';

const Stack = createStackNavigator();

const AppNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#4A90D9',
        },
        headerTintColor: '#FFFFFF', // White text
        headerTitleStyle: {
          fontFamily: 'Lato-Bold', // Original font choice
          fontSize: 18,
        },
        headerBackTitleVisible: false,
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'TantrumTracker' }} />
      <Stack.Screen name="Record" component={RecordScreen} options={{ title: 'Record' }}/>
      <Stack.Screen name="Reflection" component={ReflectionScreen} options={{ title: 'Reflection' }}/>
      <Stack.Screen name="Insights" component={InsightsScreen} options={{ title: 'Insights' }} />
    </Stack.Navigator>
  );
};
export default AppNavigator;