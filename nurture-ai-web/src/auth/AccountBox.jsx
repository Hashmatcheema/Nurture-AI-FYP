import React, { useState } from "react";
import { motion } from "framer-motion";
import { AccountContext } from "./AccountContext";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";

const backdropVariants = {
  expanded: {
    width: "233%",
    height: "1050px",
    borderRadius: "20%",
    transform: "rotate(60deg)",
  },
  collapsed: {
    width: "160%",
    height: "550px",
    borderRadius: "50%",
    transform: "rotate(60deg)",
  },
};

const expandingTransition = {
  type: "spring",
  duration: 2.3,
  stiffness: 30,
};

export default function AccountBox() {
  const [isExpanded, setExpanded] = useState(false);
  const [active, setActive] = useState("signin");

  const playExpandingAnimation = () => {
    setExpanded(true);
    setTimeout(() => {
      setExpanded(false);
    }, expandingTransition.duration * 1000 - 1500);
  };

  const switchToSignup = () => {
    playExpandingAnimation();
    setTimeout(() => {
      setActive("signup");
    }, 400);
  };

  const switchToSignin = () => {
    playExpandingAnimation();
    setTimeout(() => {
      setActive("signin");
    }, 400);
  };

  const contextValue = { switchToSignup, switchToSignin };

  return (
    <AccountContext.Provider value={contextValue}>
      <div className="account-box">
        <div className="account-box-top">
          <motion.div
            className={`account-box-backdrop ${isExpanded ? "account-box-backdrop-expanded" : ""}`}
            initial={false}
            animate={isExpanded ? "expanded" : "collapsed"}
            variants={backdropVariants}
            transition={expandingTransition}
          />
          {active === "signin" && (
            <div className="account-box-header">
              <div className="account-box-header-text">Welcome</div>
              <div className="account-box-header-text">Back</div>
              <div className="account-box-small-text">Please sign-in to continue!</div>
            </div>
          )}
          {active === "signup" && (
            <div className="account-box-header">
              <div className="account-box-header-text">Create</div>
              <div className="account-box-header-text">Account</div>
              <div className="account-box-small-text">Please sign-up to continue!</div>
            </div>
          )}
        </div>
        <div className="account-box-inner">
          {active === "signin" && <LoginForm />}
          {active === "signup" && <SignupForm />}
        </div>
      </div>
    </AccountContext.Provider>
  );
}