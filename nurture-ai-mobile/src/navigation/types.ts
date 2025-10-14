// Navigation types for the app
export type RootTabParamList = {
  CryClassifier: undefined;
  SleepMonitor: undefined;
  Nutrition: undefined;
  Chatbot: undefined;
};

// Declare global types for React Navigation
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootTabParamList {}
  }
}
