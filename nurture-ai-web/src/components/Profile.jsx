import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { getAuth } from "firebase/auth";
import Navbar from "./Navbar";
import ReturnButton from "./ReturnButton";

const Profile = ({ user }) => {

  return (
    <div className="profile-container">
      <Navbar user={user} />
      <motion.div className="profile-content">
        <h1 className="profile-title">Profile</h1>
        <p className="profile-description">User: {user.email}</p>
        <p className="profile-description">
          This page is under development. More features will be added later.
        </p>
        <ReturnButton />
      </motion.div>
    </div>
  );
};

export default Profile;