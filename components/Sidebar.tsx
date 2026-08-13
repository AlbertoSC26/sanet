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
  X,
} from "lucide-react";

type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  rol:
    | "ADMIN"
    | "COBRADOR";
};

const menu = [
  {
    nombre: "Dashboard",
    href: "/dashboard",
    icono: LayoutDashboard,
    roles: [
      "ADMIN",
      "COBRADOR",
    ],
  },

  {
    nombre: "Clientes",
    href: "/clientes",
    icono: Users,
    roles: [
      "ADMIN",
      "COBRADOR",
    ],
  },

  {
    nombre: "Planes",
    href: "/planes",
    icono: Wifi,
    roles: [
      "ADMIN",
    ],
  },

  {
    nombre: "Cobranza",
    href: "/cobranza",
    icono: WalletCards,
    roles: [
      "ADMIN",
      "COBRADOR",
    ],
  },

  {
    nombre: "Pagos",
    href: "/pagos",
    icono:
      CircleDollarSign,
    roles: [
      "ADMIN",
      "COBRADOR",
    ],
  },

  {
    nombre: "Recibos",
    href: "/recibos",
    icono: ReceiptText,
    roles: [
      "ADMIN",
      "COBRADOR",
    ],
  },

  {
    nombre: "Inventario",
    href: "/inventario",
    icono: PackageOpen,
    roles: [
      "ADMIN",
    ],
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

  const [
    menuMovilAbierto,
    setMenuMovilAbierto,
  ] = useState(false);

  /*
   * CARGAR USUARIO
   */
  useEffect(() => {
    cargarUsuario();
  }, []);

  /*
   * ESCUCHAR EL BOTÓN
   * DEL HEADER
   */
  useEffect(() => {
    function alternarMenu() {
      setMenuMovilAbierto(
        (actual) =>
          !actual
      );
    }

    window.addEventListener(
      "sanet:toggle-sidebar",
      alternarMenu
    );

    return () => {
      window.removeEventListener(
        "sanet:toggle-sidebar",
        alternarMenu
      );
    };
  }, []);

  /*
   * CERRAR AUTOMÁTICAMENTE
   * AL CAMBIAR DE PÁGINA
   */
  useEffect(() => {
    setMenuMovilAbierto(
      false
    );
  }, [pathname]);

  /*
   * CERRAR CON ESCAPE
   */
  useEffect(() => {
    function detectarEscape(
      event: KeyboardEvent
    ) {
      if (
        event.key ===
        "Escape"
      ) {
        setMenuMovilAbierto(
          false
        );
      }
    }

    document.addEventListener(
      "keydown",
      detectarEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        detectarEscape
      );
    };
  }, []);

  /*
   * EVITAR QUE EL CONTENIDO
   * DE ATRÁS HAGA SCROLL
   * CUANDO EL MENÚ ESTÁ ABIERTO
   */
  useEffect(() => {
    if (
      !menuMovilAbierto
    ) {
      document.body.style
        .overflow = "";

      return;
    }

    document.body.style
      .overflow = "hidden";

    return () => {
      document.body.style
        .overflow = "";
    };
  }, [menuMovilAbierto]);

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
      setCargando(
        false
      );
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
      setMenuMovilAbierto(
        false
      );

      router.push("/");

      router.refresh();
    }
  }

  const menuVisible =
    menu.filter(
      (item) => {
        if (!usuario) {
          return false;
        }

        return item.roles.includes(
          usuario.rol
        );
      }
    );

  return (
    <>
      {/* FONDO OSCURO MÓVIL */}
      <button
        type="button"
        aria-label="Cerrar menú"
        onClick={() =>
          setMenuMovilAbierto(
            false
          )
        }
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          menuMovilAbierto
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex min-h-screen w-72 max-w-[85vw] shrink-0 flex-col bg-slate-950 text-white shadow-2xl transition-transform duration-300 ease-out lg:static lg:z-auto lg:w-64 lg:max-w-none lg:translate-x-0 lg:shadow-none ${
          menuMovilAbierto
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        {/* LOGO */}
        <div className="flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-slate-800 px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Wifi
                size={22}
                strokeWidth={
                  2.5
                }
              />
            </div>

            <div className="min-w-0">
              <p className="text-lg font-black tracking-tight">
                SANET
              </p>

              <p className="truncate text-xs text-slate-400">
                Panel administrativo
              </p>
            </div>
          </div>

          {/* CERRAR MÓVIL */}
          <button
            type="button"
            onClick={() =>
              setMenuMovilAbierto(
                false
              )
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 text-slate-300 transition hover:bg-slate-900 hover:text-white lg:hidden"
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        {/* USUARIO */}
        <div className="shrink-0 border-b border-slate-800 p-4">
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
                  {
                    usuario.nombre
                  }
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
        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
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
                (
                  item.href !==
                    "/dashboard" &&
                  pathname.startsWith(
                    `${item.href}/`
                  )
                );

              return (
                <Link
                  key={
                    item.nombre
                  }
                  href={
                    item.href
                  }
                  onClick={() =>
                    setMenuMovilAbierto(
                      false
                    )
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
        <div className="shrink-0 border-t border-slate-800 p-4">
          {usuario?.rol ===
            "ADMIN" && (
            <Link
              href="/configuracion"
              onClick={() =>
                setMenuMovilAbierto(
                  false
                )
              }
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
            <LogOut
              size={19}
            />

            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}