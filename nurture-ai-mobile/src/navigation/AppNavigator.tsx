import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// Import screens
import {
  CryClassifierScreen,
  SleepMonitorScreen,
  NutritionScreen,
  ChatbotScreen,
} from '../screens';

// Import types
import { RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();

const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap;

            switch (route.name) {
              case 'CryClassifier':
                iconName = focused ? 'mic' : 'mic-outline';
                break;
              case 'SleepMonitor':
                iconName = focused ? 'bed' : 'bed-outline';
                break;
              case 'Nutrition':
                iconName = focused ? 'restaurant' : 'restaurant-outline';
                break;
              case 'Chatbot':
                iconName = focused ? 'chatbubble' : 'chatbubble-outline';
                break;
              default:
                iconName = 'help-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#6366f1',
          tabBarInactiveTintColor: '#6b7280',
          tabBarStyle: {
            backgroundColor: '#ffffff',
            borderTopWidth: 1,
            borderTopColor: '#e5e7eb',
            paddingBottom: 5,
            paddingTop: 5,
            height: 60,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500',
          },
          headerStyle: {
            backgroundColor: '#6366f1',
          },
          headerTintColor: '#ffffff',
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 18,
          },
        })}
      >
        <Tab.Screen
          name="CryClassifier"
          component={CryClassifierScreen}
          options={{
            title: 'Cry Classifier',
            headerTitle: 'Cry Classifier',
          }}
        />
        <Tab.Screen
          name="SleepMonitor"
          component={SleepMonitorScreen}
          options={{
            title: 'Sleep Monitor',
            headerTitle: 'Sleep Monitor',
          }}
        />
        <Tab.Screen
          name="Nutrition"
          component={NutritionScreen}
          options={{
            title: 'Nutrition',
            headerTitle: 'Nutrition Advisory',
          }}
        />
        <Tab.Screen
          name="Chatbot"
          component={ChatbotScreen}
          options={{
            title: 'Chatbot',
            headerTitle: 'AI Chatbot',
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
