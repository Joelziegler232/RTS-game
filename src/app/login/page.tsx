"use client";
import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import axios from "axios";

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

      console.log("Respuesta de signIn:", res);

      if (res?.error) {
        if (res.error === "Tu cuenta está bloqueada. Revisa tu correo para desbloquearla.") {
          setError("Tu cuenta está bloqueada. Usa el botón de abajo para solicitar un enlace de desbloqueo.");
        } else {
          setError(res.error);
        }
        return;
      }

      if (res?.ok) {
        console.log("Inicio de sesión exitoso, redirigiendo a /welcome...");
        router.push("/welcome");
        router.refresh();
      } else {
        setError("Error inesperado al iniciar sesión");
      }
    } catch (error) {
      console.error("Error en handleSubmit:", error);
      setError("Error al iniciar sesión");
    }
  };

  const handleRequestUnlock = async () => {
    setError(undefined);
    setSuccess(undefined);

    if (!email) {
      setError("Por favor, ingresa tu email antes de solicitar el desbloqueo");
      return;
    }

    try {
      // hacemos la petición a la API para solicitar el desbloqueo
      const response = await axios.post("/api/auth/request-unlock", { email });
      setSuccess("Correo de desbloqueo enviado. Revisa tu bandeja de entrada.");
    } catch (error: any) {
      console.error("Error en request-unlock:", error);
      setError(error.response?.data?.error || "Error al solicitar el desbloqueo");
    }
  };

  const handleRegisterClick = (e: React.MouseEvent) => {
    e.preventDefault();
    router.push("/register");
  };

  const handleForgotPasswordClick = (e: React.MouseEvent) => {
    e.preventDefault();
    router.push("/forgot-password");
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <main className="app-shell flex flex-col items-center justify-center">
      <h2 className="app-title mb-2 text-center">Iniciar Sesion</h2>
      <p className="app-subtitle mb-6 text-center">Accede para continuar tu progreso.</p>
      <div className="flex justify-center items-center w-full max-w-md">
        <form onSubmit={handleSubmit} className="app-auth-card app-slide-up flex w-full flex-col items-center justify-center gap-1">
          <div className="w-full mb-4">
            <label htmlFor="email" className="mb-1 block text-sm font-semibold text-teal-900">Email</label>
            <input
              type="email"
              id="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full"
            />
          </div>
          <div className="w-full mb-4 relative">
            <label htmlFor="password" className="mb-1 block text-sm font-semibold text-teal-900">Contrasena</label>
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full"
            />
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="absolute right-2 top-10 rounded-md px-1 text-teal-900 hover:text-amber-700 focus:outline-none"
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                {showPassword ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                )}
              </svg>
            </button>
          </div>
          <button
            type="submit"
            className="app-btn-primary"
          >
            Iniciar Sesion
          </button>
          {error && <p className="app-error w-full">{error}</p>}
          {success && <p className="app-success w-full">{success}</p>}
          {error?.includes("cuenta está bloqueada") && (
            <button
              type="button"
              onClick={handleRequestUnlock}
              className="mt-2 w-full rounded-xl bg-amber-500 px-4 py-2.5 font-semibold text-white hover:bg-amber-600"
            >
              Solicitar Desbloqueo
            </button>
          )}
        </form>
      </div>
      <p className="mt-4 text-center text-lg text-teal-950 md:text-xl">
        ¿No tienes una cuenta?{" "}
        <a href="/register" onClick={handleRegisterClick} className="app-link-inline">
          Registrarte
        </a>
      </p>
      <p className="mt-3 text-center text-lg text-teal-950 md:text-xl">
        ¿Olvidaste tu contrasena?{" "}
        <a href="/forgot-password" onClick={handleForgotPasswordClick} className="app-link-inline">
          Recuperar contraseña
        </a>
      </p>
    </main>
  );
};

export default LoginPage;