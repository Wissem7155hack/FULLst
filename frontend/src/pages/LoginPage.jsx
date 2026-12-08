import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api.js";
import LoginForm from "../components/LoginForm.jsx";
import AnimatedBackground from "../components/AnimatedBackground.jsx";

export default function LoginPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (credentials) => {
    setError("");
    setLoading(true);
    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "admin" || data.user.role === "moderator") {
        navigate("/dashboard");
      } else {
        navigate("/taches");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <AnimatedBackground />
      <div className="glass-card w-full max-w-md p-8 shadow-2xl">
        <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#000000]">
          Team Task Manager
        </h1>
        <p className="mt-1.5 mb-7 text-[15px] text-[#6e6e73]">
          Connectez-vous pour gérer vos tâches d'équipe.
        </p>

        <LoginForm onSubmit={handleLogin} loading={loading} error={error} />

        <p className="mt-7 text-center text-sm text-[#6e6e73]">
          Pas encore de compte ?{" "}
          <Link to="/inscription" className="text-[#0071e3] hover:underline">
            S'inscrire
          </Link>
        </p>
      </div>
    </div>
  );
}
