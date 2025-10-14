import { motion } from "framer-motion";

const CustomButton = ({ onClick, label, className = "", type = "button" }) => {
  return (
    <motion.button
      type={type}
      className={`custom-button ${className}`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
    >
      {label}
    </motion.button>
  );
};

export default CustomButton;