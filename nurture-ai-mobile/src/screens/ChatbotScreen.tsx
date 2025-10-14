import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Card, Button, Snackbar, Surface } from 'react-native-paper';
import { sendChatMessage } from '../services/api';
import { useAuth } from '../context';
import { colors, typography, spacing, borderRadius } from '../theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const ChatbotScreen: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello! I\'m your AI parenting assistant. How can I help you today?',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const flatListRef = useRef<FlatList>(null);
  const { user, logout } = useAuth();

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    // Scroll to bottom when new message is added
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const result = await sendChatMessage(userMessage.content);
      
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.response,
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      setErrorMessage('Failed to send message. Please check your connection and try again.');
      setShowSnackbar(true);
    } finally {
      setIsLoading(false);
      // Scroll to bottom when response arrives
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const renderMessage = ({ item: message }: { item: ChatMessage }) => (
    <View
      style={[
        styles.messageContainer,
        message.role === 'user' ? styles.userMessage : styles.assistantMessage,
      ]}
    >
      <Surface
        style={[
          styles.messageBubble,
          message.role === 'user' ? styles.userBubble : styles.assistantBubble,
        ]}
        elevation={1}
      >
        <Text
          style={[
            styles.messageText,
            message.role === 'user' ? styles.userMessageText : styles.assistantMessageText,
          ]}
        >
          {message.content}
        </Text>
      </Surface>
    </View>
  );

  const renderLoadingMessage = () => (
    <View style={[styles.messageContainer, styles.assistantMessage]}>
      <Surface style={[styles.messageBubble, styles.assistantBubble]} elevation={1}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.messageText, styles.assistantMessageText, styles.loadingText]}>
            Thinking...
          </Text>
        </View>
      </Surface>
    </View>
  );

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          }
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Surface style={styles.header} elevation={2}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.title}>AI Parenting Assistant</Text>
              <Text style={styles.subtitle}>Ask me anything about baby care</Text>
            </View>
            <Button
              mode="contained"
              onPress={handleLogout}
              style={styles.logoutButton}
              buttonColor={colors.error}
              textColor={colors.onError}
            >
              Sign Out
            </Button>
          </View>
        </Surface>

        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={isLoading ? renderLoadingMessage : null}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        <Surface style={styles.inputContainer} elevation={2}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask about feeding, sleep, development..."
              placeholderTextColor={colors.text.hint}
              multiline
              maxLength={500}
            />
            <Button
              mode="contained"
              onPress={sendMessage}
              disabled={!inputText.trim() || isLoading}
              loading={isLoading}
              style={styles.sendButton}
              contentStyle={styles.sendButtonContent}
            >
              Send
            </Button>
          </View>
        </Surface>
        
        <Snackbar
          visible={showSnackbar}
          onDismiss={() => setShowSnackbar(false)}
          duration={4000}
          style={styles.snackbar}
        >
          {errorMessage}
        </Snackbar>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body2,
    color: colors.text.secondary,
  },
  logoutButton: {
    borderRadius: borderRadius.md,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: spacing.md,
    paddingBottom: spacing.sm,
  },
  messageContainer: {
    marginBottom: spacing.md,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    marginLeft: spacing.xxl,
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    marginRight: spacing.xxl,
  },
  messageBubble: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: borderRadius.xs,
  },
  assistantBubble: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: borderRadius.xs,
  },
  messageText: {
    ...typography.body1,
    lineHeight: 22,
  },
  userMessageText: {
    color: colors.onPrimary,
  },
  assistantMessageText: {
    color: colors.text.primary,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    fontStyle: 'italic',
    marginLeft: spacing.sm,
  },
  inputContainer: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body1,
    maxHeight: 100,
    marginRight: spacing.sm,
    backgroundColor: colors.background,
  },
  sendButton: {
    borderRadius: borderRadius.xl,
  },
  sendButtonContent: {
    paddingHorizontal: spacing.md,
  },
  snackbar: {
    backgroundColor: colors.error,
  },
});

export default ChatbotScreen;