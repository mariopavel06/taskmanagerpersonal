"use client";

import { FormEvent, useState } from "react";
import { Lock } from "lucide-react";
import { supabase } from "../../lib/supabase";
import styles from "./Login.module.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMsg("Email sau parolă incorectă.");
    }

    setLoading(false);
  };

  return (
    <div className={styles.loginContainer}>
      <div className={styles.loginCard}>
        <div className={styles.header}>
          <div className={styles.iconBadge}>
            <Lock size={20} strokeWidth={2.2} />
          </div>
          <h1 className={styles.title}>Task-uri</h1>
          <p className={styles.subtitle}>Autentificare privată</p>
        </div>

        <form className={styles.form} onSubmit={handleLogin}>
          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email
            </label>
            <input
              id="email"
              type="email"
              className={styles.input}
              placeholder="email@exemplu.ro"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Parolă
            </label>
            <input
              id="password"
              type="password"
              className={styles.input}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={loading || !email.trim() || !password}
          >
            {loading ? "Se conectează..." : "Intră în cont"}
          </button>
        </form>
      </div>
    </div>
  );
}
