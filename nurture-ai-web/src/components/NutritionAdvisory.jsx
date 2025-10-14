import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  CakeIcon, 
  UserIcon, 
  ScaleIcon, 
  HeartIcon, 
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowPathIcon
} from "@heroicons/react/24/outline";
import { getAuth } from "firebase/auth";
import { ref, set, get, push } from "firebase/database";
import { database } from "../services/firebase";
import { postNutrition } from "../services/api";
import Navbar from "./Navbar";
import ReturnButton from "./ReturnButton";

const NutritionAdvisory = () => {
  const auth = getAuth();
  const [currentStep, setCurrentStep] = useState('form'); // 'form', 'loading', 'plan'
  const [formData, setFormData] = useState({
    age: '',
    weight: '',
    feedingType: '',
    complementaryFeeding: '',
    allergies: '',
    goal: ''
  });
  const [errors, setErrors] = useState({});
  const [nutritionPlan, setNutritionPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [existingPlan, setExistingPlan] = useState(null);

  // Check for existing nutrition plan on component mount
  useEffect(() => {
    if (auth.currentUser) {
      checkExistingPlan();
    }
  }, [auth.currentUser]);

  const checkExistingPlan = async () => {
    try {
      const userRef = ref(database, `users/${auth.currentUser.uid}/nutritionPlans`);
      const snapshot = await get(userRef);
      
      if (snapshot.exists()) {
        const plans = snapshot.val();
        const latestPlan = Object.values(plans).sort((a, b) => b.createdAt - a.createdAt)[0];
        setExistingPlan(latestPlan);
        setCurrentStep('plan');
        setNutritionPlan(latestPlan.plan);
        setFormData(latestPlan.inputData);
      }
    } catch (error) {
      console.warn('Could not fetch existing nutrition plan:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Age validation
    if (!formData.age || formData.age === '') {
      newErrors.age = 'Age is required';
    } else if (isNaN(formData.age) || formData.age < 0 || formData.age > 24) {
      newErrors.age = 'Age must be between 0 and 24 months';
    }

    // Weight validation
    if (!formData.weight || formData.weight === '') {
      newErrors.weight = 'Weight is required';
    } else if (isNaN(formData.weight) || formData.weight < 0 || formData.weight > 20) {
      newErrors.weight = 'Weight must be between 0 and 20 kg';
    }

    // Required field validations
    if (!formData.feedingType) {
      newErrors.feedingType = 'Feeding type is required';
    }
    if (!formData.complementaryFeeding) {
      newErrors.complementaryFeeding = 'Please specify if complementary feeding has started';
    }
    if (!formData.goal.trim()) {
      newErrors.goal = 'Please describe your primary goal or concern';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setCurrentStep('loading');

    try {
      // Call the nutrition API
      const response = await postNutrition(formData);
      
      if (response.data.status === 'success') {
        const planData = {
          inputData: response.data.input_data,
          plan: response.data.nutrition_plan,
          createdAt: Date.now()
        };

        // Save to Firebase
        await saveNutritionPlan(planData);
        
        setNutritionPlan(response.data.nutrition_plan);
        setCurrentStep('plan');
      } else {
        throw new Error(response.data.error || 'Failed to generate nutrition plan');
      }
    } catch (error) {
      console.error('Error generating nutrition plan:', error);
      setErrors({ submit: 'Failed to generate nutrition plan. Please try again.' });
      setCurrentStep('form');
    } finally {
      setLoading(false);
    }
  };

  const saveNutritionPlan = async (planData) => {
    try {
      const userRef = ref(database, `users/${auth.currentUser.uid}/nutritionPlans`);
      const newPlanRef = push(userRef);
      await set(newPlanRef, planData);
    } catch (error) {
      console.warn('Could not save nutrition plan to Firebase:', error);
      // Continue without Firebase - plan is still generated
    }
  };

  const handleRegenerate = () => {
    setCurrentStep('form');
    setErrors({});
  };

  const renderForm = () => (
    <motion.div 
      className="nutrition-form"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="form-header">
        <CakeIcon className="form-icon" />
        <h2>Nutrition Assessment</h2>
        <p>Help us create a personalized nutrition plan for your baby</p>
      </div>

      <form onSubmit={handleSubmit} className="nutrition-form-content">
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="age">
              <UserIcon className="input-icon" />
              Infant Age (months) *
            </label>
            <input
              type="number"
              id="age"
              value={formData.age}
              onChange={(e) => handleInputChange('age', e.target.value)}
              placeholder="e.g., 6"
              min="0"
              max="24"
              step="0.5"
              className={errors.age ? 'error' : ''}
            />
            {errors.age && <span className="error-message">{errors.age}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="weight">
              <ScaleIcon className="input-icon" />
              Current Weight (kg) *
            </label>
            <input
              type="number"
              id="weight"
              value={formData.weight}
              onChange={(e) => handleInputChange('weight', e.target.value)}
              placeholder="e.g., 7.5"
              min="0"
              max="20"
              step="0.1"
              className={errors.weight ? 'error' : ''}
            />
            {errors.weight && <span className="error-message">{errors.weight}</span>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="feedingType">
            <HeartIcon className="input-icon" />
            Feeding Type *
          </label>
          <select
            id="feedingType"
            value={formData.feedingType}
            onChange={(e) => handleInputChange('feedingType', e.target.value)}
            className={errors.feedingType ? 'error' : ''}
          >
            <option value="">Select feeding type</option>
            <option value="Breastfed">Breastfed</option>
            <option value="Formula-fed">Formula-fed</option>
            <option value="Mixed">Mixed (Breast + Formula)</option>
          </select>
          {errors.feedingType && <span className="error-message">{errors.feedingType}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="complementaryFeeding">
            <CakeIcon className="input-icon" />
            Complementary Feeding Started *
          </label>
          <select
            id="complementaryFeeding"
            value={formData.complementaryFeeding}
            onChange={(e) => handleInputChange('complementaryFeeding', e.target.value)}
            className={errors.complementaryFeeding ? 'error' : ''}
          >
            <option value="">Select option</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
          {errors.complementaryFeeding && <span className="error-message">{errors.complementaryFeeding}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="allergies">
            <ExclamationTriangleIcon className="input-icon" />
            Allergies or Health Conditions
          </label>
          <textarea
            id="allergies"
            value={formData.allergies}
            onChange={(e) => handleInputChange('allergies', e.target.value)}
            placeholder="e.g., No known allergies, or specify any allergies or health conditions"
            rows="3"
          />
        </div>

        <div className="form-group">
          <label htmlFor="goal">
            <HeartIcon className="input-icon" />
            Primary Goal or Concern *
          </label>
          <textarea
            id="goal"
            value={formData.goal}
            onChange={(e) => handleInputChange('goal', e.target.value)}
            placeholder="e.g., Ensure balanced nutrition, address underweight concerns, introduce solid foods"
            rows="3"
            className={errors.goal ? 'error' : ''}
          />
          {errors.goal && <span className="error-message">{errors.goal}</span>}
        </div>

        {errors.submit && (
          <div className="error-banner">
            <ExclamationTriangleIcon />
            {errors.submit}
          </div>
        )}

        <button type="submit" className="submit-button">
          <CheckCircleIcon />
          Generate Nutrition Plan
        </button>
      </form>
    </motion.div>
  );

  const renderLoading = () => (
    <motion.div 
      className="loading-container"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="loading-content">
        <ArrowPathIcon className="loading-spinner" />
        <h3>Generating Your Nutrition Plan</h3>
        <p>Our AI is analyzing your baby's information and creating a personalized nutrition plan...</p>
      </div>
    </motion.div>
  );

  const renderPlan = () => (
    <motion.div 
      className="nutrition-plan"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="plan-header">
        <CheckCircleIcon className="success-icon" />
        <h2>Your Personalized Nutrition Plan</h2>
        <p>Based on your baby's age, weight, and feeding preferences</p>
      </div>

      <div className="plan-content">
        <div className="plan-text-scrollable">
          {nutritionPlan}
        </div>
      </div>

      <div className="plan-actions">
        <button onClick={handleRegenerate} className="regenerate-button">
          <ArrowPathIcon />
          Update Information & Regenerate
        </button>
      </div>
    </motion.div>
  );

  return (
    <div className="nutrition-advisory">
      <Navbar user={auth.currentUser} />
      <motion.div className="nutrition-advisory-content">
        {currentStep === 'form' && renderForm()}
        {currentStep === 'loading' && renderLoading()}
        {currentStep === 'plan' && renderPlan()}
        <ReturnButton />
      </motion.div>
    </div>
  );
};

export default NutritionAdvisory;