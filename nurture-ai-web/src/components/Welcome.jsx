import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "./Navbar";
import {
  MicrophoneIcon,
  MoonIcon,
  CakeIcon,
  ChatBubbleLeftRightIcon,
} from "@heroicons/react/24/outline";

const Welcome = ({ user }) => {
  const navigate = useNavigate();
  const modules = [
    { name: "Cry Classification", icon: MicrophoneIcon, path: "/cry" },
    { name: "Sleep Monitoring", icon: MoonIcon, path: "/sleep" },
    { name: "Nutrition Advisory", icon: CakeIcon, path: "/nutrition" },
    { name: "AI Chatbot", icon: ChatBubbleLeftRightIcon, path: "/chatbot" },
  ];

  return (
    <div className="welcome-container">
      <Navbar user={user} />
      <motion.div className="welcome-content">
        <p className="welcome-description">
          OUR NEW PRODUCT
        </p>
        <div className="welcome-grid">
          {modules.map((module) => (
            <motion.div
              key={module.name}
              className="welcome-card"
              onClick={() => navigate(module.path)}
            >
              <module.icon />
              <h2 className="welcome-card-title">{module.name}</h2>
              <p className="welcome-card-description">
                {module.name === "Cry Classification"
                  ? "Analyze your baby's cries to understand their needs."
                  : "Coming soon..."}
              </p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default Welcome;