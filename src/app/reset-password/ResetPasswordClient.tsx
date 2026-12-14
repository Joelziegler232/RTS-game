"use client";

import { useState, useEffect, FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AuthShell, authLinkClass } from "@/app/components/AuthShell";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Notice } from "@/components/ui-medieval/Notice";
import { PasswordField } from "@/components/ui-medieval/PasswordField";

function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();  
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      setError("El enlace no es válido. Pedí uno nuevo.");
    }
  }, [token]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    try {
      // Realizar la petición a la API para restablecer la contraseña
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudo guardar la contraseña.");
      }
      setMessage("Contraseña guardada. Te llevamos a iniciar sesión...");
      setTimeout(() => router.push("/login"), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AuthShell title="Nueva contraseña">
      <form onSubmit={handleSubmit} className="grid gap-4">
        <PasswordField id="password" label="Nueva contraseña" name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <PasswordField id="confirmPassword" label="Repetir contraseña" name="confirmPassword" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
        {error && <Notice type="error">{error}</Notice>}
        {message && <Notice type="success">{message}</Notice>}
        <MedievalButton type="submit">Guardar contraseña</MedievalButton>
      </form>
      <p className="mt-5 text-center"><Link href="/login" className={authLinkClass}>Volver a iniciar sesión</Link></p>
    </AuthShell>
  );
}

export default function ResetPassword() {
  return (
    <Suspense fallback={<p className="app-shell text-center">Cargando...</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
