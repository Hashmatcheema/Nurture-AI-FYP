import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { auth } from "./services/firebase";
import { onAuthStateChanged } from "firebase/auth";
import SplashScreen from "./components/SplashScreen";
import IntroPage from "./components/IntroPage";
import AuthPage from "./components/AuthPage";
import Welcome from "./components/Welcome";
import CryRecorder from "./components/CryRecorder";
import SleepMonitor from "./components/SleepMonitor";
import NutritionAdvisory from "./components/NutritionAdvisory";
import Chatbot from "./components/Chatbot";
import Profile from "./components/Profile";
import Navbar from "./components/Navbar";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setTimeout(() => {
        setIsLoading(false);
      }, 1500); 
    });
    return () => unsubscribe();
  }, []);
  

  useEffect(() => {
    if (isLoading) return;

    if (user) {
      if (["/splash", "/intro", "/auth"].includes(location.pathname)) {
        navigate("/welcome");
      }
    } else {
      if (!["/splash", "/intro", "/auth"].includes(location.pathname)) {
        navigate("/splash");
      }
    }
  }, [user, isLoading, location.pathname, navigate]);

  if (isLoading) {
    return <SplashScreen />;
  }

  const showNavbar = user && !["/splash", "/intro", "/auth"].includes(location.pathname);

  return (
    <div>
      {showNavbar && <Navbar user={user} />}
      <Routes>
        <Route path="/splash" element={<SplashScreen />} />
        <Route path="/intro" element={<IntroPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/welcome" element={user ? <Welcome user={user} /> : <Navigate to="/auth" />} />
        <Route path="/cry" element={user ? <CryRecorder /> : <Navigate to="/auth" />} />
        <Route path="/sleep" element={user ? <SleepMonitor /> : <Navigate to="/auth" />} />
        <Route path="/nutrition" element={user ? <NutritionAdvisory /> : <Navigate to="/auth" />} />
        <Route path="/chatbot" element={user ? <Chatbot /> : <Navigate to="/auth" />} />
        <Route path="/profile" element={user ? <Profile user={user} /> : <Navigate to="/auth" />} />
        <Route path="*" element={<Navigate to="/splash" />} />
      </Routes>
    </div>
  );
}

export default App;