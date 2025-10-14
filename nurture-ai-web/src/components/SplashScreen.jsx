import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import nurtureAiLogo from "../assets/nurture-ai-logo.png"; // ✅ PNG version

const SplashScreen = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/intro");
    }, 2000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="splash-screen">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.5 }}
      >
        <img
          src={nurtureAiLogo}
          alt="Nurture AI Logo"
          className="w-3/5 max-w-xs"
          draggable={false}
        />
      </motion.div>
    </div>
  );
};

export default SplashScreen;
