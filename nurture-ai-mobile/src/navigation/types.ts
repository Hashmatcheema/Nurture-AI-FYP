//src/navigation/types.ts
// Navigation types for the app
export type RootTabParamList = {
  CryClassifier: undefined;
  SleepMonitor: undefined;
  Nutrition: undefined;
  Chatbot: undefined;
};

// Profile is accessible via navigation but not as a tab
export type RootStackParamList = RootTabParamList & {
  Profile: undefined;
};

// Declare global types for React Navigation
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootTabParamList {}
  }
}
