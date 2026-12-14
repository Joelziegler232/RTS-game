"use client";

import { useState, useEffect, FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AuthShell, authLinkClass } from "@/app/components/AuthShell";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Notice } from "@/components/ui-medieval/Notice";

// ← Componente interno con el hook
function UnlockForm() {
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

    try {
      const response = await fetch("/api/auth/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo desbloquear la cuenta.");

      setMessage("Cuenta desbloqueada. Te llevamos a iniciar sesión...");
      setTimeout(() => router.push("/login"), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <AuthShell title="Desbloquear cuenta" subtitle="Confirmá para volver a entrar a tu aldea.">
      <form onSubmit={handleSubmit} className="grid gap-4">
        {error && <Notice type="error">{error}</Notice>}
        {message && <Notice type="success">{message}</Notice>}
        <MedievalButton type="submit">Desbloquear</MedievalButton>
      </form>
      <p className="mt-5 text-center"><Link href="/login" className={authLinkClass}>Volver a iniciar sesión</Link></p>
    </AuthShell>
  );
}

export default function UnlockAccount() {
  return (
    <Suspense fallback={<p className="app-shell text-center">Cargando...</p>}>
      <UnlockForm />
    </Suspense>
  );
}
