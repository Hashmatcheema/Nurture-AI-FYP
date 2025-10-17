//src/screens/NutritionScreen.tsx
import React, { useState, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { generateNutritionPlan as generateNutritionPlanAPI } from '../services/api';
import { firestore } from '../services/firebaseConfig';
import { collection, addDoc } from 'firebase/firestore';

interface BabyProfile {
  name: string;
  age: string;
  weight: string;
  allergies: string;
  mealTypes: string[];
}

interface NutritionPlan {
  plan: string;
  inputData: {
    age: number;
    weight: number;
    feeding_type: string;
    complementary_feeding: string;
    allergies: string;
    goal: string;
  };
  createdAt: number;
}

const NutritionScreen: React.FC = () => {
  const [babyProfile, setBabyProfile] = useState<BabyProfile>({
    name: '',
    age: '',
    weight: '',
    allergies: '',
    mealTypes: [],
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [nutritionPlan, setNutritionPlan] = useState<NutritionPlan | null>(null);
  const [showForm, setShowForm] = useState(true);

  const mealTypeOptions = [
    'Breast milk',
    'Formula',
    'Pureed vegetables',
    'Pureed fruits',
    'Baby cereals',
    'Soft finger foods',
    'Family foods',
  ];

  const handleInputChange = (field: keyof BabyProfile, value: string | string[]) => {
    setBabyProfile(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleMealTypeToggle = (mealType: string) => {
    setBabyProfile(prev => ({
      ...prev,
      mealTypes: prev.mealTypes.includes(mealType)
        ? prev.mealTypes.filter(type => type !== mealType)
        : [...prev.mealTypes, mealType],
    }));
  };

  const validateForm = (): boolean => {
    if (!babyProfile.name.trim()) {
      Alert.alert('Validation Error', 'Please enter your baby\'s name');
      return false;
    }
    if (!babyProfile.age || isNaN(Number(babyProfile.age)) || Number(babyProfile.age) < 0 || Number(babyProfile.age) > 24) {
      Alert.alert('Validation Error', 'Please enter a valid age between 0 and 24 months');
      return false;
    }
    if (!babyProfile.weight || isNaN(Number(babyProfile.weight)) || Number(babyProfile.weight) < 0 || Number(babyProfile.weight) > 20) {
      Alert.alert('Validation Error', 'Please enter a valid weight between 0 and 20 kg');
      return false;
    }
    if (babyProfile.mealTypes.length === 0) {
      Alert.alert('Validation Error', 'Please select at least one preferred meal type');
      return false;
    }
    return true;
  };

  const formatNutritionPlan = (planText: string): string => {
    // Replace asterisk-bold text with proper headings
    let formattedText = planText;
    
    // Replace ** headings ** with proper formatting
    formattedText = formattedText.replace(/\*\*(.*?)\*\*/g, '\n\n$1\n');
    
    // Replace * list items with proper formatting
    formattedText = formattedText.replace(/^\s*\*\s+(.*)$/gm, '• $1');
    
    // Clean up multiple newlines
    formattedText = formattedText.replace(/\n{3,}/g, '\n\n');
    
    return formattedText.trim();
  };

  const generateNutritionPlan = async () => {
    if (!validateForm()) return;

    try {
      setIsGenerating(true);

      // Determine feeding type based on meal types
      const hasBreastMilk = babyProfile.mealTypes.includes('Breast milk');
      const hasFormula = babyProfile.mealTypes.includes('Formula');
      const hasSolidFoods = babyProfile.mealTypes.some(type => 
        !['Breast milk', 'Formula'].includes(type)
      );

      let feedingType = 'Mixed';
      if (hasBreastMilk && !hasFormula && !hasSolidFoods) {
        feedingType = 'Breastfed';
      } else if (hasFormula && !hasBreastMilk && !hasSolidFoods) {
        feedingType = 'Formula-fed';
      }

      const complementaryFeeding = hasSolidFoods ? 'Yes' : 'No';

      const nutritionData = {
        age: Number(babyProfile.age),
        weight: Number(babyProfile.weight),
        feedingType,
        complementaryFeeding,
        allergies: babyProfile.allergies || 'None',
        goal: `Create a comprehensive nutrition plan for ${babyProfile.name} based on their preferences: ${babyProfile.mealTypes.join(', ')}`,
      };

      const result = await generateNutritionPlanAPI(nutritionData);
      
      const plan: NutritionPlan = {
        plan: formatNutritionPlan(result.nutrition_plan),
        inputData: result.input_data,
        createdAt: Date.now(),
      };
      setNutritionPlan(plan);
      setShowForm(false);
    } catch (error) {
      console.error('Error generating nutrition plan:', error);
      Alert.alert(
        'Generation Failed',
        'Failed to generate nutrition plan. Please check your internet connection and try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const saveToFirestore = async () => {
    if (!nutritionPlan) return;

    try {
      setIsSaving(true);

      // In a real app, you would get the current user ID
      // For now, we'll use a placeholder
      const userId = 'current_user_id'; // Replace with actual user ID

      const planData = {
        ...nutritionPlan,
        babyName: babyProfile.name,
        userId,
        savedAt: Date.now(),
      };

      await addDoc(collection(firestore, 'nutritionPlans'), planData);
      
      Alert.alert('Success', 'Nutrition plan saved successfully!');
    } catch (error) {
      console.error('Error saving to Firestore:', error);
      Alert.alert('Save Failed', 'Failed to save nutrition plan. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setBabyProfile({
      name: '',
      age: '',
      weight: '',
      allergies: '',
      mealTypes: [],
    });
    setNutritionPlan(null);
    setShowForm(true);
  };

  const renderForm = () => (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Baby Nutrition Profile</Text>
        <Text style={styles.subtitle}>Create a personalized nutrition plan</Text>
      </View>

      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Basic Information</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Baby's Name *</Text>
          <TextInput
            style={styles.textInput}
            value={babyProfile.name}
            onChangeText={(value) => handleInputChange('name', value)}
            placeholder="Enter baby's name"
            placeholderTextColor="#9ca3af"
          />
        </View>

        <View style={styles.inputRow}>
          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Age (months) *</Text>
            <TextInput
              style={styles.textInput}
              value={babyProfile.age}
              onChangeText={(value) => handleInputChange('age', value)}
              placeholder="e.g., 6"
              keyboardType="numeric"
              placeholderTextColor="#9ca3af"
            />
          </View>

          <View style={[styles.inputGroup, styles.halfWidth]}>
            <Text style={styles.label}>Weight (kg) *</Text>
            <TextInput
              style={styles.textInput}
              value={babyProfile.weight}
              onChangeText={(value) => handleInputChange('weight', value)}
              placeholder="e.g., 7.5"
              keyboardType="numeric"
              placeholderTextColor="#9ca3af"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Allergies (optional)</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={babyProfile.allergies}
            onChangeText={(value) => handleInputChange('allergies', value)}
            placeholder="List any known allergies or leave blank if none"
            multiline
            numberOfLines={3}
            placeholderTextColor="#9ca3af"
          />
        </View>
      </View>

      <View style={styles.formSection}>
        <Text style={styles.sectionTitle}>Preferred Meal Types *</Text>
        <Text style={styles.sectionSubtitle}>Select all that apply</Text>
        
        <View style={styles.mealTypesContainer}>
          {mealTypeOptions.map((mealType) => (
            <TouchableOpacity
              key={mealType}
              style={[
                styles.mealTypeButton,
                babyProfile.mealTypes.includes(mealType) && styles.mealTypeButtonSelected,
              ]}
              onPress={() => handleMealTypeToggle(mealType)}
            >
              <Text
                style={[
                  styles.mealTypeButtonText,
                  babyProfile.mealTypes.includes(mealType) && styles.mealTypeButtonTextSelected,
                ]}
              >
                {mealType}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
        onPress={generateNutritionPlan}
        disabled={isGenerating}
      >
        {isGenerating ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.generateButtonText}>Generate Nutrition Plan</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );

  const renderNutritionPlan = () => (
    <ScrollView style={styles.planContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.planHeader}>
        <Text style={styles.planTitle}>Nutrition Plan for {babyProfile.name}</Text>
        <Text style={styles.planSubtitle}>Generated on {new Date(nutritionPlan!.createdAt).toLocaleDateString()}</Text>
      </View>

      <View style={styles.planCard}>
        <ScrollView style={styles.planContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.planText}>{nutritionPlan!.plan}</Text>
        </ScrollView>
      </View>

      <View style={styles.planActions}>
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={saveToFirestore}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.saveButtonText}>Save to Profile</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.newPlanButton} onPress={resetForm}>
          <Text style={styles.newPlanButtonText}>Create New Plan</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {showForm ? renderForm() : renderNutritionPlan()}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  formContainer: {
    flex: 1,
    padding: 20,
    
  },
  planContainer: {
    flex: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  formSection: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfWidth: {
    width: '48%',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
    color: '#1f2937',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  mealTypesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mealTypeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
    marginBottom: 8,
  },
  mealTypeButtonSelected: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  mealTypeButtonText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  mealTypeButtonTextSelected: {
    color: '#ffffff',
  },
  generateButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  generateButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  generateButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  planHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  planTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
    textAlign: 'center',
  },
  planSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  planCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  planContent: {
    maxHeight: 400,
  },
  planText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#374151',
    padding: 20,
  },
  planActions: {
    gap: 12,
  },
  saveButton: {
    backgroundColor: '#10b981',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  newPlanButton: {
    backgroundColor: '#6b7280',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  newPlanButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default NutritionScreen;