import React, { useContext, useState } from "react";
import { Marginer } from "./Marginer";
import { AccountContext } from "./AccountContext";
import { login } from "./authService";
import { useNavigate } from "react-router-dom";

export function LoginForm() {
  const { switchToSignup } = useContext(AccountContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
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
        <Marginer direction="vertical" margin={10} />
        <a className="account-box-muted-link" href="#">
          Forget your password?
        </a>
        <Marginer direction="vertical" margin="1.6em" />
        <button className="account-box-submit" type="submit">
          Signin
        </button>
        <Marginer direction="vertical" margin="5px" />
        <p className="account-box-line-text">
          Don't have an account?{" "}
          <a className="account-box-bold-link" onClick={switchToSignup}>
            Signup
          </a>
        </p>
        {error && <p className="auth-error">{error}</p>}
      </form>
    </div>
  );
}