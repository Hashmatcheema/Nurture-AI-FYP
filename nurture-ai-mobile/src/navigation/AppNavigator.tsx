//src/navigation/AppNavigator.tsx
import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { TouchableOpacity, View, Text, Modal, StyleSheet, Alert } from 'react-native';

// Import screens
import {
  CryClassifierScreen,
  SleepMonitorScreen,
  NutritionScreen,
  ChatbotScreen,
  ProfileScreen,
} from '../screens';

// Import auth context
import { useAuth } from '../context/AuthContext';

// Import types
import { RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();

const AppNavigator: React.FC = () => {
  const [menuVisible, setMenuVisible] = useState(false);
  const [profileVisible, setProfileVisible] = useState(false);
  const { logout } = useAuth();

  const ProfileModal = () => (
    <Modal
      visible={profileVisible}
      animationType="slide"
      onRequestClose={() => setProfileVisible(false)}
    >
      <ProfileScreen onClose={() => setProfileVisible(false)} />
    </Modal>
  );

  const MenuModal = ({ navigation }: { navigation: any }) => (
    <Modal
      visible={menuVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setMenuVisible(false)}
    >
      <TouchableOpacity 
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setMenuVisible(false)}
      >
        <View style={styles.menuContainer}>
           <TouchableOpacity 
             style={styles.menuItem}
             onPress={() => {
               setMenuVisible(false);
               setProfileVisible(true);
             }}
           >
            <Ionicons name="person" size={20} color="#374151" />
            <Text style={styles.menuItemText}>Profile</Text>
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => {
              setMenuVisible(false);
              Alert.alert('About', 'Nurture AI v1.0.0\n\nYour intelligent parenting assistant for baby care, nutrition, and sleep monitoring.');
            }}
          >
            <Ionicons name="information-circle" size={20} color="#374151" />
            <Text style={styles.menuItemText}>About</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => {
              setMenuVisible(false);
              Alert.alert(
                'Help & Support',
                'Need assistance?\n\n• Cry Classification: Record baby cries for analysis\n• Sleep Monitoring: Track baby movements during sleep\n• Nutrition: Get personalized feeding plans\n• Chatbot: Ask parenting questions\n\nContact: support@nurtureai.com'
              );
            }}
          >
            <Ionicons name="help-circle" size={20} color="#374151" />
            <Text style={styles.menuItemText}>Help</Text>
          </TouchableOpacity>

          <View style={styles.menuDivider} />

           <TouchableOpacity 
             style={[styles.menuItem, styles.signOutItem]}
             onPress={() => {
               setMenuVisible(false);
               Alert.alert(
                 'Sign Out',
                 'Are you sure you want to sign out?',
                 [
                   {
                     text: 'Cancel',
                     style: 'cancel',
                   },
                   {
                     text: 'Sign Out',
                     style: 'destructive',
                     onPress: async () => {
                       try {
                         await logout();
                       } catch (error) {
                         console.error('Sign out error:', error);
                         Alert.alert('Error', 'Failed to sign out. Please try again.');
                       }
                     },
                   },
                 ]
               );
             }}
           >
            <Ionicons name="log-out" size={20} color="#dc2626" />
            <Text style={[styles.menuItemText, styles.signOutText]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route, navigation }) => ({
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
          headerRight: () => (
            <View>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => setMenuVisible(true)}
              >
                <Ionicons name="ellipsis-horizontal" size={24} color="#ffffff" />
              </TouchableOpacity>
               <MenuModal navigation={navigation} />
               <ProfileModal />
             </View>
           ),
        })}
      >
        <Tab.Screen
          name="CryClassifier"
          component={CryClassifierScreen}
          options={{
            title: 'Cry Classifier',
            headerTitle: 'Nurture AI',
          }}
        />
        <Tab.Screen
          name="SleepMonitor"
          component={SleepMonitorScreen}
          options={{
            title: 'Sleep Monitor',
            headerTitle: 'Nurture AI',
          }}
        />
        <Tab.Screen
          name="Nutrition"
          component={NutritionScreen}
          options={{
            title: 'Nutrition',
            headerTitle: 'Nurture AI',
          }}
        />
        <Tab.Screen
          name="Chatbot"
          component={ChatbotScreen}
          options={{
            title: 'Chatbot',
            headerTitle: 'Nurture AI',
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  headerButton: {
    marginRight: 16,
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(63, 58, 78, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 16,
  },
  menuContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 180,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 12,
    fontWeight: '500',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginHorizontal: 8,
    marginVertical: 4,
  },
  signOutItem: {
    // Specific styles for sign out item
  },
  signOutText: {
    color: '#dc2626',
  },
});

export default AppNavigator;