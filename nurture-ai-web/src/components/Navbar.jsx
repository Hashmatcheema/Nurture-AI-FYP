import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuth, signOut } from "firebase/auth";
import { motion } from "framer-motion";
import {
  Bars3Icon,
  UserIcon,
  MicrophoneIcon,
  MoonIcon,
  CakeIcon,
  ChatBubbleLeftRightIcon,
} from "@heroicons/react/24/outline";

const Navbar = ({ user }) => {
  const navigate = useNavigate();
  const auth = getAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/");
      setMenuOpen(false);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const modules = [
    { name: "Cry Classification", icon: MicrophoneIcon, path: "/cry" },
    { name: "Sleep Monitoring", icon: MoonIcon, path: "/sleep" },
    { name: "Nutrition Advisory", icon: CakeIcon, path: "/nutrition" },
    { name: "AI Chatbot", icon: ChatBubbleLeftRightIcon, path: "/chatbot" },
    { name: "Profile", icon: UserIcon, path: "/profile" },
  ];

  return (
    <>
      <nav className="navbar">
        <button
          className="navbar-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <Bars3Icon />
        </button>
        <div className="navbar-brand">Nurture AI</div>
        <div className="navbar-profile">
          <button onClick={() => navigate("/profile")} className="profile-button">
            <UserIcon />
          </button>
        </div>
      </nav>
      <motion.div
        className="sidebar"
        initial={{ x: "-100%" }}
        animate={{ x: menuOpen ? 0 : "-100%" }}
        transition={{ duration: 0.3 }}
        onHoverStart={() => setMenuOpen(true)}
        onHoverEnd={() => setMenuOpen(false)}
      >
        {modules.map((module) => (
          <div
            key={module.name}
            className="sidebar-item"
            onClick={() => {
              navigate(module.path);
              setMenuOpen(false);
            }}
          >
            <module.icon className="sidebar-icon" />
            <span>{module.name}</span>
          </div>
        ))}
        <div className="sidebar-item" onClick={handleLogout}>
          <span>Logout</span>
        </div>
      </motion.div>
    </>
  );
};
export default Navbar;