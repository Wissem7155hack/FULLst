import { useState } from "react";
import Input from "./Input.jsx";
import Button from "./Button.jsx";

export default function SignupForm({ onSubmit, loading, error }) {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ nom, email, password });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="rounded-xl border border-[#d70015]/15 bg-[#fff1f0] px-4 py-2.5 text-sm text-[#d70015]">
          {error}
        </div>
      )}

      <Input
        label="Nom complet"
        type="text"
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        placeholder="Alice Martin"
        required
      />

      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="alice@equipe.fr"
        required
      />

      <Input
        label="Mot de passe"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        required
      />

      <Button type="submit" disabled={loading} className="mt-2 w-full">
        {loading ? "Création..." : "Créer mon compte"}
      </Button>
    </form>
  );
}
