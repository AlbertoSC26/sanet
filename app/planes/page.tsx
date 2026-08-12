"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import {
  Wifi,
  Plus,
  Search,
  CircleCheck,
  CircleX,
  LoaderCircle,
  TriangleAlert,
  DollarSign,
  Gauge,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import ProteccionRuta from "../../components/ProteccionRuta";

type Plan = {
  id: number;
  nombre: string;
  velocidad: number;
  precio: number;
  descripcion: string | null;
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
};

export default function PlanesPage() {
  const [planes, setPlanes] =
    useState<Plan[]>([]);

  const [
    busqueda,
    setBusqueda,
  ] = useState("");

  const [
    cargando,
    setCargando,
  ] = useState(true);

  const [
    guardando,
    setGuardando,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  useEffect(() => {
    cargarPlanes();
  }, []);

  async function cargarPlanes() {
    try {
      setCargando(true);
      setError("");

      const respuesta =
        await fetch(
          "/api/planes",
          {
            cache: "no-store",
          }
        );

      if (!respuesta.ok) {
        throw new Error(
          "No se pudieron cargar los planes"
        );
      }

      const datos =
        await respuesta.json();

      setPlanes(datos);
    } catch (error) {
      console.error(error);

      setError(
        "No se pudieron cargar los planes."
      );
    } finally {
      setCargando(false);
    }
  }

  async function crearPlan(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    try {
      setGuardando(true);

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(
          formulario
        );

      const datos =
        Object.fromEntries(
          formData.entries()
        );

      const respuesta =
        await fetch(
          "/api/planes",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify(
              datos
            ),
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo crear el plan"
        );
      }

      alert(
        "Plan creado correctamente."
      );

      formulario.reset();

      await cargarPlanes();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo crear el plan"
      );
    } finally {
      setGuardando(false);
    }
  }

  const planesFiltrados =
    planes.filter((plan) => {
      const texto =
        busqueda
          .toLowerCase()
          .trim();

      return (
        plan.nombre
          .toLowerCase()
          .includes(texto) ||
        `${plan.velocidad}`.includes(
          texto
        ) ||
        `${plan.precio}`.includes(
          texto
        )
      );
    });

  const activos =
    planes.filter(
      (plan) => plan.activo
    ).length;

  const inactivos =
    planes.filter(
      (plan) => !plan.activo
    ).length;

  return (
    <ProteccionRuta
      roles={["ADMIN"]}
    >
      <main className="min-h-screen bg-slate-100 text-slate-900">
        <div className="flex min-h-screen">
          <Sidebar />

          <section className="min-w-0 flex-1">
            <Header
              titulo="Planes"
              descripcion="Administra los planes de Internet de SANET"
            />

            <div className="p-5 lg:p-8">
              <div className="mx-auto max-w-6xl">
                {/* ENCABEZADO */}
                <div className="mb-7">
                  <h2 className="text-2xl font-black tracking-tight">
                    Planes de Internet
                  </h2>

                  <p className="mt-1 text-slate-500">
                    Crea y administra las
                    velocidades y precios
                    de SANET.
                  </p>
                </div>

                {/* ESTADÍSTICAS */}
                <div className="grid gap-4 md:grid-cols-3">
                  <Tarjeta
                    titulo="Total de planes"
                    valor={planes.length.toString()}
                    icono={
                      <Wifi
                        size={22}
                      />
                    }
                    estilo="bg-blue-50 text-blue-600"
                  />

                  <Tarjeta
                    titulo="Planes activos"
                    valor={activos.toString()}
                    icono={
                      <CircleCheck
                        size={22}
                      />
                    }
                    estilo="bg-green-50 text-green-600"
                  />

                  <Tarjeta
                    titulo="Planes inactivos"
                    valor={inactivos.toString()}
                    icono={
                      <CircleX
                        size={22}
                      />
                    }
                    estilo="bg-red-50 text-red-600"
                  />
                </div>

                <div className="mt-6 grid gap-6 xl:grid-cols-3">
                  {/* FORMULARIO */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-6">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Plus
                          size={22}
                        />
                      </div>

                      <h3 className="mt-4 text-lg font-black">
                        Nuevo plan
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        Agrega una nueva
                        velocidad y
                        mensualidad.
                      </p>
                    </div>

                    <form
                      onSubmit={
                        crearPlan
                      }
                      className="space-y-5"
                    >
                      <Campo
                        etiqueta="Nombre del plan"
                        nombre="nombre"
                        placeholder="Ej. Hogar"
                        requerido
                      />

                      <Campo
                        etiqueta="Velocidad"
                        nombre="velocidad"
                        placeholder="50"
                        type="number"
                        icono={
                          <Gauge
                            size={
                              18
                            }
                          />
                        }
                        requerido
                      />

                      <Campo
                        etiqueta="Precio mensual"
                        nombre="precio"
                        placeholder="450"
                        type="number"
                        icono={
                          <DollarSign
                            size={
                              18
                            }
                          />
                        }
                        requerido
                      />

                      <div>
                        <label className="mb-2 block text-sm font-bold text-slate-700">
                          Descripción
                        </label>

                        <textarea
                          name="descripcion"
                          rows={4}
                          placeholder="Ej. Ideal para navegación, streaming y redes sociales."
                          className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={
                          guardando
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {guardando ? (
                          <LoaderCircle
                            size={
                              19
                            }
                            className="animate-spin"
                          />
                        ) : (
                          <Plus
                            size={
                              19
                            }
                          />
                        )}

                        {guardando
                          ? "Guardando..."
                          : "Crear plan"}
                      </button>
                    </form>
                  </div>

                  {/* LISTADO */}
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                      <div>
                        <h3 className="font-black">
                          Planes
                          registrados
                        </h3>

                        <p className="text-sm text-slate-500">
                          {
                            planesFiltrados.length
                          }{" "}
                          registros
                          encontrados
                        </p>
                      </div>

                      <div className="flex items-center rounded-xl border border-slate-200 px-3 md:w-72">
                        <Search
                          size={18}
                          className="text-slate-400"
                        />

                        <input
                          value={
                            busqueda
                          }
                          onChange={(
                            e
                          ) =>
                            setBusqueda(
                              e
                                .target
                                .value
                            )
                          }
                          placeholder="Buscar plan..."
                          className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
                        />
                      </div>
                    </div>

                    {cargando && (
                      <div className="flex items-center justify-center gap-3 py-20">
                        <LoaderCircle
                          size={24}
                          className="animate-spin text-blue-600"
                        />

                        <span className="font-semibold text-slate-500">
                          Cargando
                          planes...
                        </span>
                      </div>
                    )}

                    {!cargando &&
                      error && (
                        <div className="py-16 text-center">
                          <TriangleAlert
                            size={40}
                            className="mx-auto text-red-400"
                          />

                          <p className="mt-4 font-bold">
                            {error}
                          </p>
                        </div>
                      )}

                    {!cargando &&
                      !error &&
                      planesFiltrados.length >
                        0 && (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                              <tr>
                                <th className="px-6 py-4">
                                  Plan
                                </th>

                                <th className="px-6 py-4">
                                  Velocidad
                                </th>

                                <th className="px-6 py-4">
                                  Precio
                                </th>

                                <th className="px-6 py-4">
                                  Estado
                                </th>
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                              {planesFiltrados.map(
                                (
                                  plan
                                ) => (
                                  <tr
                                    key={
                                      plan.id
                                    }
                                    className="hover:bg-slate-50"
                                  >
                                    <td className="px-6 py-4">
                                      <div>
                                        <p className="font-bold">
                                          {
                                            plan.nombre
                                          }
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                          {plan.descripcion ||
                                            "Sin descripción"}
                                        </p>
                                      </div>
                                    </td>

                                    <td className="px-6 py-4">
                                      <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                                        {
                                          plan.velocidad
                                        }{" "}
                                        Mbps
                                      </span>
                                    </td>

                                    <td className="px-6 py-4 font-black">
                                      $
                                      {Number(
                                        plan.precio
                                      ).toLocaleString(
                                        "es-MX",
                                        {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }
                                      )}
                                    </td>

                                    <td className="px-6 py-4">
                                      {plan.activo ? (
                                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                                          Activo
                                        </span>
                                      ) : (
                                        <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                                          Inactivo
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                )
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}

                    {!cargando &&
                      !error &&
                      planesFiltrados.length ===
                        0 && (
                        <div className="px-6 py-16 text-center">
                          <Wifi
                            size={
                              42
                            }
                            className="mx-auto text-slate-300"
                          />

                          <p className="mt-4 font-bold text-slate-700">
                            {busqueda
                              ? "No encontramos planes"
                              : "Todavía no hay planes"}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            {busqueda
                              ? "Intenta otra búsqueda."
                              : "Crea tu primer plan desde el formulario."}
                          </p>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </ProteccionRuta>
  );
}

function Tarjeta({
  titulo,
  valor,
  icono,
  estilo,
}: {
  titulo: string;
  valor: string;
  icono: React.ReactNode;
  estilo: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">
            {titulo}
          </p>

          <p className="mt-2 text-3xl font-black">
            {valor}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${estilo}`}
        >
          {icono}
        </div>
      </div>
    </div>
  );
}

function Campo({
  etiqueta,
  nombre,
  placeholder,
  type = "text",
  icono,
  requerido = false,
}: {
  etiqueta: string;
  nombre: string;
  placeholder?: string;
  type?: string;
  icono?: React.ReactNode;
  requerido?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold text-slate-700">
        {etiqueta}

        {requerido && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <div className="flex items-center rounded-xl border border-slate-200 bg-white px-4 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
        {icono && (
          <span className="shrink-0 text-slate-400">
            {icono}
          </span>
        )}

        <input
          name={nombre}
          type={type}
          placeholder={
            placeholder
          }
          required={
            requerido
          }
          min={
            type === "number"
              ? "1"
              : undefined
          }
          className="w-full bg-transparent px-2 py-3.5 outline-none"
        />
      </div>
    </div>
  );
}