import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api.js";
import SignupForm from "../components/SignupForm.jsx";
import AnimatedBackground from "../components/AnimatedBackground.jsx";

export default function SignupPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignup = async (formData) => {
    setError("");
    setLoading(true);
    try {
      const data = await apiRequest("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(formData),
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
        <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
          Créer un compte
        </h1>
        <p className="mt-1.5 mb-7 text-[15px] text-[#6e6e73]">
          Rejoignez votre espace Team Task Manager.
        </p>

        <SignupForm onSubmit={handleSignup} loading={loading} error={error} />

        <p className="mt-7 text-center text-sm text-[#6e6e73]">
          Déjà inscrit ?{" "}
          <Link to="/login" className="text-[#0071e3] hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
