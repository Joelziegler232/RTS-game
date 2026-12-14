"use client";
import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Link from "next/link";
import { AuthShell, authLinkClass } from "@/app/components/AuthShell";
import { Field } from "@/components/ui-medieval/Field";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Notice } from "@/components/ui-medieval/Notice";
import { PasswordField } from "@/components/ui-medieval/PasswordField";

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [success, setSuccess] = useState<string | undefined>();
  const router = useRouter();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(undefined);
    setSuccess(undefined);

    try {
      //llamamos a signIn de next-auth
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        if (res.error === "Tu cuenta está bloqueada. Revisa tu correo para desbloquearla.") {
          setError("Tu cuenta está bloqueada. Usá el botón de abajo para pedir un enlace de desbloqueo.");
        } else {
          setError(res.error);
        }
        return;
      }

      if (res?.ok) {
        router.push("/welcome");
        router.refresh();
      } else {
        setError("No se pudo iniciar sesión. Probá de nuevo.");
      }
    } catch (error) {
      console.error("Error en handleSubmit:", error);
      setError("No se pudo iniciar sesión. Probá de nuevo.");
    }
  };

  const handleRequestUnlock = async () => {
    setError(undefined);
    setSuccess(undefined);

    if (!email) {
      setError("Escribí tu email para pedir el desbloqueo.");
      return;
    }

    try {
      // hacemos la petición a la API para solicitar el desbloqueo
      await axios.post("/api/auth/request-unlock", { email });
      setSuccess("Te enviamos un correo para desbloquear la cuenta.");
    } catch (error: any) {
      console.error("Error en request-unlock:", error);
      setError(error.response?.data?.error || "No se pudo pedir el desbloqueo.");
    }
  };

  return (
    <AuthShell title="Iniciar sesión" subtitle="Tu aldea te espera.">
      <form onSubmit={handleSubmit} className="grid gap-4">
        <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <PasswordField id="password" label="Contraseña" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <Notice type="error">{error}</Notice>}
        {success && <Notice type="success">{success}</Notice>}
        <MedievalButton type="submit">Iniciar sesión</MedievalButton>
        {error?.includes("cuenta está bloqueada") && (
          <MedievalButton variant="secondary" onClick={handleRequestUnlock}>Pedir desbloqueo</MedievalButton>
        )}
      </form>
      <p className="mt-5 text-center">¿No tenés cuenta? <Link href="/register" className={authLinkClass}>Crear cuenta</Link></p>
      <p className="mt-2 text-center"><Link href="/forgot-password" className={authLinkClass}>Olvidé mi contraseña</Link></p>
    </AuthShell>
  );
};

export default LoginPage;
