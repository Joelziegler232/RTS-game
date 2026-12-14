
"use client";
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState, ChangeEvent, FormEvent } from 'react';
import { AuthShell } from '@/app/components/AuthShell';
import { Field } from '@/components/ui-medieval/Field';
import { buttonClass, MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { Notice } from '@/components/ui-medieval/Notice';

async function patchProfile(userId: string, init: RequestInit) {
  const response = await fetch(`/api/users/${userId}`, { method: 'PATCH', ...init });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || 'No se pudo guardar. Probá de nuevo.');
  return result;
}

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const [name, setName] = useState(session?.user?.name || '');
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(session?.user?.profilePicture || null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (session?.user?.name) {
      setName(session.user.name);
    }
    if (session?.user?.profilePicture) {
      setPreviewUrl(session.user.profilePicture);
    } else {
      setPreviewUrl(null);
    }
  }, [session]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        setError('La imagen no puede pesar más de 5 MB.');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError('Elegí un archivo de imagen.');
        return;
      }
      setProfilePicture(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!session?.user?.id) {
      setError('Tu sesión venció. Volvé a iniciar sesión.');
      return;
    }

    if (name.trim().length < 3 || name.trim().length > 20) {
      setError('El nombre debe tener entre 3 y 20 caracteres.');
      return;
    }

    const formData = new FormData();
    if (name.trim() !== session.user.name) formData.append('fullname', name.trim());
    if (profilePicture) formData.append('profilePicture', profilePicture);

    try {
      const result = await patchProfile(session.user.id, { body: formData });
      setSuccess(result.message || 'Perfil actualizado.');
      await update({ name: result.user.name, profilePicture: result.user.profilePicture });
      setName(result.user.name);
      setPreviewUrl(result.user.profilePicture);
      setProfilePicture(null);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteProfilePicture = async () => {
    setError(null);
    setSuccess(null);
    if (!session?.user?.id) return;

    try {
      const result = await patchProfile(session.user.id, {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deleteProfilePicture: true }),
      });
      setSuccess(result.message || 'Foto eliminada.');
      await update({ name: result.user.name, profilePicture: null });
      setPreviewUrl(null);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (status === 'loading') return <p className="app-shell text-center">Cargando...</p>;
  if (!session) return null;

  return (
    <AuthShell title="Tu perfil">
      <div className="text-center">
        {previewUrl ? (
          <Image src={previewUrl} alt="Foto de perfil" width={96} height={96} className="mx-auto h-24 w-24 rounded-full border-4 border-gold object-cover" />
        ) : (
          <div aria-hidden className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-gold bg-wood font-display text-4xl font-bold text-gold">
            {(session.user.name || 'J').charAt(0).toUpperCase()}
          </div>
        )}
        <p className="mt-2 break-words">{session.user.isGuest ? session.user.name : session.user.email}</p>
      </div>
      {session.user.isGuest ? (
        <div className="mt-5 grid gap-4 text-center">
          <p>Estás en la demo. Tu aldea se borra a las 24 horas.</p>
          <Link href="/register" className={buttonClass('primary')}>Crear cuenta</Link>
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
        <Field id="name" label="Nombre de jugador" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} required />
        <Field id="profilePicture" label="Foto de perfil" type="file" accept="image/*" onChange={handleFileChange} />
        {error && <Notice type="error">{error}</Notice>}
        {success && <Notice type="success">{success}</Notice>}
        <MedievalButton type="submit">Guardar cambios</MedievalButton>
        {session.user.profilePicture && (
          <MedievalButton variant="secondary" onClick={handleDeleteProfilePicture}>Quitar foto</MedievalButton>
        )}
      </form>
      )}
      <div className="mt-6 grid gap-3 border-t border-[#b08a55] pt-5 sm:grid-cols-2">
        <Link href="/welcome" className={buttonClass('secondary')}>Volver</Link>
        <MedievalButton variant="danger" onClick={() => signOut({ callbackUrl: '/login' })}>Cerrar sesión</MedievalButton>
      </div>
    </AuthShell>
  );
}
