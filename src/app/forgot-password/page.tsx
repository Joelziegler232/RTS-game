"use client";
import { useState, FormEvent } from "react";
import Link from "next/link";
import { AuthShell, authLinkClass } from "@/app/components/AuthShell";
import { Field } from "@/components/ui-medieval/Field";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Notice } from "@/components/ui-medieval/Notice";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudo enviar el correo.");
      }
      setMessage("Te enviamos el correo. Revisá tu bandeja de entrada.");
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AuthShell title="Recuperar contraseña" subtitle="Te enviamos un enlace para crear una nueva.">
      <form onSubmit={handleSubmit} className="grid gap-4">
        <Field id="email" label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {error && <Notice type="error">{error}</Notice>}
        {message && <Notice type="success">{message}</Notice>}
        <MedievalButton type="submit">Enviar enlace</MedievalButton>
      </form>
      <p className="mt-5 text-center"><Link href="/login" className={authLinkClass}>Volver a iniciar sesión</Link></p>
    </AuthShell>
  );
}
