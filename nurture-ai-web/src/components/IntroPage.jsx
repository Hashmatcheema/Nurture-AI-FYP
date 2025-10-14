import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import CustomButton from "./CustomButton";
import FallingText from "./FallingText";

const IntroPage = () => {
  const navigate = useNavigate();

  const handleContinue = () => {
    navigate("/auth");
  };

  return (
    <div className="intro-page min-h-screen-100vh flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.5 }}
        className="w-full h-full flex flex-col items-center justify-center"
      >
        <FallingText
          text="Take Care of Your Baby in Better Ways Now - Welcome to Nurture AI - Your partner in parenting."
          highlightWords={["Take Care", "Baby", "Nurture AI", "partner"]}
          trigger="click"
          backgroundColor="transparent"
          wireframes={false}
          gravity={0.8}
          fontSize="2rem"
        />
        <div className="mt-8">
          <CustomButton onClick={handleContinue} label="Continue" />
        </div>
      </motion.div>
    </div>
  );
};

export default IntroPage;