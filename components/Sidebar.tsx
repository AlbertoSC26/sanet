"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
} from "react";

import {
  usePathname,
  useRouter,
} from "next/navigation";

import {
  Wifi,
  LayoutDashboard,
  Users,
  WalletCards,
  ReceiptText,
  CircleDollarSign,
  Settings,
  LogOut,
  PackageOpen,
  LoaderCircle,
} from "lucide-react";

type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  rol: "ADMIN" | "COBRADOR";
};

const menu = [
  {
    nombre: "Dashboard",
    href: "/dashboard",
    icono: LayoutDashboard,
    roles: ["ADMIN", "COBRADOR"],
  },
  {
    nombre: "Clientes",
    href: "/clientes",
    icono: Users,
    roles: ["ADMIN", "COBRADOR"],
  },
  {
    nombre: "Planes",
    href: "/planes",
    icono: Wifi,
    roles: ["ADMIN"],
  },
  {
    nombre: "Cobranza",
    href: "/cobranza",
    icono: WalletCards,
    roles: ["ADMIN", "COBRADOR"],
  },
  {
    nombre: "Pagos",
    href: "/pagos",
    icono: CircleDollarSign,
    roles: ["ADMIN", "COBRADOR"],
  },
  {
    nombre: "Recibos",
    href: "/recibos",
    icono: ReceiptText,
    roles: ["ADMIN", "COBRADOR"],
  },
  {
    nombre: "Inventario",
    href: "/inventario",
    icono: PackageOpen,
    roles: ["ADMIN"],
  },
];

export default function Sidebar() {
  const pathname =
    usePathname();

  const router =
    useRouter();

  const [
    usuario,
    setUsuario,
  ] = useState<Usuario | null>(
    null
  );

  const [
    cargando,
    setCargando,
  ] = useState(true);

  useEffect(() => {
    cargarUsuario();
  }, []);

  async function cargarUsuario() {
    try {
      const respuesta =
        await fetch(
          "/api/auth/me",
          {
            cache: "no-store",
          }
        );

      if (!respuesta.ok) {
        router.push("/");
        return;
      }

      const datos =
        await respuesta.json();

      setUsuario(
        datos.usuario
      );
    } catch (error) {
      console.error(
        "ERROR SIDEBAR:",
        error
      );
    } finally {
      setCargando(false);
    }
  }

  async function cerrarSesion() {
    try {
      await fetch(
        "/api/auth/logout",
        {
          method: "POST",
        }
      );
    } catch (error) {
      console.error(
        "ERROR LOGOUT:",
        error
      );
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  const menuVisible =
    menu.filter((item) => {
      if (!usuario) {
        return false;
      }

      return item.roles.includes(
        usuario.rol
      );
    });

  return (
    <aside className="hidden min-h-screen w-64 shrink-0 flex-col bg-slate-950 text-white lg:flex">
      {/* LOGO */}
      <div className="flex h-[76px] items-center gap-3 border-b border-slate-800 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
          <Wifi
            size={22}
            strokeWidth={2.5}
          />
        </div>

        <div>
          <p className="text-lg font-black tracking-tight">
            SANET
          </p>

          <p className="text-xs text-slate-400">
            Panel administrativo
          </p>
        </div>
      </div>

      {/* USUARIO */}
      <div className="border-b border-slate-800 p-4">
        {cargando ? (
          <div className="flex items-center gap-3 rounded-xl bg-slate-900 p-3">
            <LoaderCircle
              size={18}
              className="animate-spin text-blue-400"
            />

            <span className="text-sm text-slate-400">
              Cargando...
            </span>
          </div>
        ) : usuario ? (
          <div className="flex items-center gap-3 rounded-xl bg-slate-900 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-black">
              {usuario.nombre
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {usuario.nombre}
              </p>

              <p className="text-xs text-slate-400">
                {usuario.rol ===
                "ADMIN"
                  ? "Administrador"
                  : "Cobrador"}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* MENÚ */}
      <nav className="flex-1 space-y-1 p-4">
        <p className="mb-3 px-3 text-xs font-bold uppercase tracking-widest text-slate-500">
          Administración
        </p>

        {menuVisible.map(
          (item) => {
            const Icon =
              item.icono;

            const activo =
              pathname ===
                item.href ||
              (item.href !==
                "/dashboard" &&
                pathname.startsWith(
                  `${item.href}/`
                ));

            return (
              <Link
                key={
                  item.nombre
                }
                href={
                  item.href
                }
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  activo
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-950/20"
                    : "text-slate-400 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon
                  size={19}
                />

                {
                  item.nombre
                }
              </Link>
            );
          }
        )}
      </nav>

      {/* PARTE INFERIOR */}
      <div className="border-t border-slate-800 p-4">
        {usuario?.rol ===
          "ADMIN" && (
          <Link
            href="/configuracion"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
              pathname.startsWith(
                "/configuracion"
              )
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <Settings
              size={19}
            />

            Configuración
          </Link>
        )}

        <button
          type="button"
          onClick={
            cerrarSesion
          }
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut size={19} />

          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}