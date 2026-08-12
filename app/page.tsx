"use client";

import {
  FormEvent,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  Wifi,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

export default function Home() {
  const router = useRouter();

  const [
    mostrarPassword,
    setMostrarPassword,
  ] = useState(false);

  const [cargando, setCargando] =
    useState(false);

  const [error, setError] =
    useState("");

  async function iniciarSesion(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    try {
      setCargando(true);
      setError("");

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(formulario);

      const usuario = String(
        formData.get("usuario") ||
          ""
      );

      const password = String(
        formData.get("password") ||
          ""
      );

      const respuesta =
        await fetch(
          "/api/auth/login",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              usuario,
              password,
            }),
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo iniciar sesión"
        );
      }

      router.push(
        "/dashboard"
      );

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo iniciar sesión"
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* LADO IZQUIERDO */}
      <section className="relative hidden overflow-hidden bg-blue-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-700 to-slate-950" />

        {/* LOGO */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-lg">
            <Wifi
              size={27}
              strokeWidth={2.5}
            />
          </div>

          <div>
            <h1 className="text-2xl font-black tracking-tight">
              SANET
            </h1>

            <p className="text-sm text-blue-100">
              Conectando tu mundo
            </p>
          </div>
        </div>

        {/* INFORMACIÓN */}
        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm backdrop-blur">
            <ShieldCheck
              size={17}
            />
            Administración segura
          </div>

          <h2 className="text-5xl font-black leading-tight">
            Tu red.
            <br />
            Tu negocio.
            <br />
            Bajo control.
          </h2>

          <p className="mt-6 max-w-lg text-lg leading-8 text-blue-100">
            Administra clientes,
            planes, mensualidades,
            pagos, adeudos y
            operaciones de SANET
            desde una sola
            plataforma.
          </p>
        </div>

        <div className="relative z-10">
          <p className="font-bold">
            SANET
          </p>

          <p className="mt-1 text-sm text-blue-200">
            Sistema de
            administración ISP
          </p>
        </div>
      </section>

      {/* LOGIN */}
      <section className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12 text-slate-900">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Wifi size={24} />
            </div>

            <div>
              <h1 className="text-xl font-black">
                SANET
              </h1>

              <p className="text-xs text-slate-500">
                Panel administrativo
              </p>
            </div>
          </div>

          <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-blue-600">
            Bienvenido a SANET
          </p>

          <h2 className="text-4xl font-black tracking-tight text-slate-950">
            Iniciar sesión
          </h2>

          <p className="mt-3 text-slate-500">
            Ingresa tus credenciales
            para acceder al panel
            administrativo.
          </p>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          <form
            onSubmit={
              iniciarSesion
            }
            className="mt-9 space-y-5"
          >
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Usuario
              </label>

              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
                <UserRound
                  size={19}
                  className="text-slate-400"
                />

                <input
                  name="usuario"
                  type="text"
                  placeholder="alberto"
                  autoComplete="username"
                  className="w-full bg-transparent px-3 py-3.5 outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Contraseña
              </label>

              <div className="flex items-center rounded-xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
                <LockKeyhole
                  size={19}
                  className="text-slate-400"
                />

                <input
                  name="password"
                  type={
                    mostrarPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-transparent px-3 py-3.5 outline-none"
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setMostrarPassword(
                      !mostrarPassword
                    )
                  }
                  className="text-slate-400 transition hover:text-slate-700"
                >
                  {mostrarPassword ? (
                    <EyeOff
                      size={19}
                    />
                  ) : (
                    <Eye
                      size={19}
                    />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cargando ? (
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
              ) : (
                <ArrowRight
                  size={19}
                />
              )}

              {cargando
                ? "Iniciando sesión..."
                : "Iniciar sesión"}
            </button>
          </form>

          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-500">
            🔒 Acceso exclusivo
            para personal autorizado
            de SANET.
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            © SANET · Sistema de
            administración
          </p>
        </div>
      </section>
    </main>
  );
}