
import React, { useState } from "react";
import "../styles/LoginPage.css";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

 const handleLogin = (e) => {
  e.preventDefault();
  window.location.href = "/dashboard";
};
  return (
    <div className="login-container">
      <div className="login-card">
        <h1>SmartBite</h1>
        <p>Smart Canteen & Hostel Food Management</p>

        <h2>Welcome Back!</h2>
        <p>Login to your account</p>

        <form onSubmit={handleLogin}>
          <label>Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Login</button>
        </form>

        <p className="login-footer">SmartBite © 2026</p>
      </div>
    </div>
  );
}

export default LoginPage;
