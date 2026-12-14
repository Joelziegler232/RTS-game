"use client";
import axios, { AxiosError } from 'axios';
import { FormEvent, useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from "next/link";
import { AuthShell, authLinkClass } from "@/app/components/AuthShell";
import { Field } from "@/components/ui-medieval/Field";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Notice } from "@/components/ui-medieval/Notice";
import { PasswordField } from "@/components/ui-medieval/PasswordField";
// registerrr 1
function RegisterPage() {
  const [error, setError] = useState<string | undefined>();
  const [success, setSuccess] = useState<string | undefined>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullname, setFullname] = useState("");
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const router = useRouter();
  
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(undefined);
    setSuccess(undefined);

    if (!fullname || !email || !password) {
      setError("Completá nombre, email y contraseña.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Escribí un email válido.");
      return;
    }

    const trimmedName = fullname.trim();
    if (trimmedName.length < 3 || trimmedName.length > 20) {
      setError("El nombre debe tener entre 3 y 20 caracteres");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmedName)) {
      setError("El nombre solo puede tener letras, números y guiones bajos.");
      return;
    }

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    try {
      // se crea el form data
      const formData = new FormData();
      formData.append('fullname', fullname.trim());
      formData.append('email', email);
      formData.append('password', password);
      if (profilePicture) formData.append('profilePicture', profilePicture);

      // se envia el form data a la api
      const signupResponse = await axios.post('/api/auth/signup', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      
      // iniciar sesión automáticamente después del registro
      const res = await signIn('credentials', {
        email: signupResponse.data.email,
        password,
        redirect: false,
      });


      if (res?.ok) {
        setSuccess("Cuenta creada exitosamente");
        setEmail("");
        setPassword("");
        setFullname("");
        setProfilePicture(null);
        router.push('/welcome');
      } else {
        console.error('Error en signIn:', res?.error);
        setError(res?.error || 'Error al autenticar el usuario');
      }
    } catch (error) {
      console.error('Error en el registro:', error);
      if (error instanceof AxiosError) {
        const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message;
        setError(errorMessage);
      } else {
        setError('No se pudo crear la cuenta. Probá de nuevo.');
      }
    }
  };

  return (
    <AuthShell title="Crear cuenta" subtitle="Fundá tu aldea en un minuto.">
      <form onSubmit={handleSubmit} className="grid gap-4">
        <div>
          <Field id="fullname" label="Nombre de jugador" name="fullname" autoComplete="username" maxLength={20} aria-describedby="fullname-help" value={fullname} onChange={(e) => setFullname(e.target.value)} required />
          <p id="fullname-help" className="mt-1 text-sm">De 3 a 20 letras, números o guiones bajos.</p>
        </div>
        <Field id="email" label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <PasswordField id="password" label="Contraseña" name="password" autoComplete="new-password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Field id="profilePicture" label="Foto de perfil (opcional)" type="file" accept="image/*" onChange={(e) => setProfilePicture(e.target.files?.[0] || null)} />
        {error && <Notice type="error">{error}</Notice>}
        {success && <Notice type="success">{success}</Notice>}
        <MedievalButton type="submit">Crear cuenta</MedievalButton>
      </form>
      <p className="mt-5 text-center">¿Ya tenés cuenta? <Link href="/login" className={authLinkClass}>Iniciar sesión</Link></p>
    </AuthShell>
  );
}

export default RegisterPage;
