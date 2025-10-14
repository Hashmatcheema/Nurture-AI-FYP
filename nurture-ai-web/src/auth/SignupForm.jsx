import React, { useContext, useState } from "react";
import { Marginer } from "./Marginer";
import { AccountContext } from "./AccountContext";
import { signup } from "./authService";
import { useNavigate } from "react-router-dom";

export function SignupForm() {
  const { switchToSignin } = useContext(AccountContext);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    try {
      await signup(email, password);
      navigate("/welcome");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="account-box">
      <form className="account-box-form" onSubmit={handleSubmit}>
        <input
          className="account-box-input"
          type="text"
          placeholder="Full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
        <input
          className="account-box-input"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="account-box-input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <input
          className="account-box-input"
          type="password"
          placeholder="Confirm password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <Marginer direction="vertical" margin={10} />
        <button className="account-box-submit" type="submit">
          Signup
        </button>
        <Marginer direction="vertical" margin="5px" />
        <p className="account-box-line-text">
          Already have an account?{" "}
          <a className="account-box-bold-link" onClick={switchToSignin}>
            Signin
          </a>
        </p>
        {error && <p className="auth-error">{error}</p>}
      </form>
    </div>
  );
}