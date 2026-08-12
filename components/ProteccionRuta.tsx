"use client";

import {
  ReactNode,
  useEffect,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  LoaderCircle,
} from "lucide-react";

type Rol =
  | "ADMIN"
  | "COBRADOR";

type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  rol: Rol;
};

type Props = {
  roles: Rol[];
  children: ReactNode;
};

export default function ProteccionRuta({
  roles,
  children,
}: Props) {
  const router =
    useRouter();

  const [
    autorizado,
    setAutorizado,
  ] = useState(false);

  const [
    cargando,
    setCargando,
  ] = useState(true);

  useEffect(() => {
    verificar();
  }, []);

  async function verificar() {
    try {
      const respuesta =
        await fetch(
          "/api/auth/me",
          {
            cache: "no-store",
          }
        );

      if (!respuesta.ok) {
        router.replace("/");
        return;
      }

      const datos =
        await respuesta.json();

      const usuario:
        Usuario =
        datos.usuario;

      if (
        !roles.includes(
          usuario.rol
        )
      ) {
        router.replace(
          "/dashboard"
        );

        return;
      }

      setAutorizado(true);
    } catch (error) {
      console.error(
        "ERROR PROTECCIÓN RUTA:",
        error
      );

      router.replace("/");
    } finally {
      setCargando(false);
    }
  }

  if (
    cargando ||
    !autorizado
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
          <LoaderCircle
            size={22}
            className="animate-spin text-blue-600"
          />

          <span className="font-semibold text-slate-500">
            Verificando permisos...
          </span>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}