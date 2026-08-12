"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  Search,
  UserPlus,
  Users,
  CircleCheck,
  TriangleAlert,
  Ban,
  MoreHorizontal,
  Filter,
  LoaderCircle,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";

type Cliente = {
  id: number;
  nombre: string;
  telefono: string;
  whatsapp: string | null;
  correo: string | null;
  direccion: string;
  localidad: string | null;
  referencia: string | null;
  plan: string;
  mensualidad: number;
  diaCorte: number;
  fechaInstalacion: string | null;
  estado: string;
  ip: string | null;
  mac: string | null;
  pppoeUsuario: string | null;
  equipo: string | null;
  serie: string | null;
  notas: string | null;
  creadoEn: string;
  actualizadoEn: string;
};

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    cargarClientes();
  }, []);

  async function cargarClientes() {
    try {
      setCargando(true);
      setError("");

      const respuesta = await fetch("/api/clientes", {
        cache: "no-store",
      });

      if (!respuesta.ok) {
        throw new Error("No se pudieron cargar los clientes");
      }

      const datos = await respuesta.json();

      setClientes(datos);
    } catch (error) {
      console.error("Error cargando clientes:", error);

      setError(
        "No se pudieron cargar los clientes desde la base de datos."
      );
    } finally {
      setCargando(false);
    }
  }

  const clientesFiltrados = clientes.filter((cliente) => {
    const texto = busqueda.toLowerCase().trim();

    return (
      cliente.nombre.toLowerCase().includes(texto) ||
      cliente.telefono.toLowerCase().includes(texto) ||
      cliente.direccion.toLowerCase().includes(texto) ||
      cliente.plan.toLowerCase().includes(texto)
    );
  });

  const totalClientes = clientes.length;

  const clientesActivos = clientes.filter(
    (cliente) => cliente.estado === "Activo"
  ).length;

  const clientesAdeudo = clientes.filter(
    (cliente) => cliente.estado === "Adeudo"
  ).length;

  const clientesSuspendidos = clientes.filter(
    (cliente) => cliente.estado === "Suspendido"
  ).length;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Clientes"
            descripcion="Administra los clientes y servicios de SANET"
          />

          <div className="p-5 lg:p-8">
            {/* ENCABEZADO */}
            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-2xl font-black tracking-tight">
                  Clientes
                </h2>

                <p className="mt-1 text-slate-500">
                  Consulta, registra y administra tus suscriptores.
                </p>
              </div>

              <Link
                href="/clientes/nuevo"
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <UserPlus size={19} />
                Nuevo cliente
              </Link>
            </div>

            {/* ESTADÍSTICAS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Tarjeta
                titulo="Total clientes"
                valor={totalClientes.toString()}
                icono={<Users size={21} />}
                estilo="bg-blue-50 text-blue-600"
              />

              <Tarjeta
                titulo="Activos"
                valor={clientesActivos.toString()}
                icono={<CircleCheck size={21} />}
                estilo="bg-green-50 text-green-600"
              />

              <Tarjeta
                titulo="Con adeudo"
                valor={clientesAdeudo.toString()}
                icono={<TriangleAlert size={21} />}
                estilo="bg-orange-50 text-orange-600"
              />

              <Tarjeta
                titulo="Suspendidos"
                valor={clientesSuspendidos.toString()}
                icono={<Ban size={21} />}
                estilo="bg-red-50 text-red-600"
              />
            </div>

            {/* TABLA */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* BUSCADOR */}
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                <div>
                  <h3 className="font-black">
                    Lista de clientes
                  </h3>

                  <p className="text-sm text-slate-500">
                    {clientesFiltrados.length} registros encontrados
                  </p>
                </div>

                <div className="flex gap-2">
                  <div className="flex min-w-0 items-center rounded-xl border border-slate-200 bg-white px-3 md:w-80">
                    <Search
                      size={18}
                      className="shrink-0 text-slate-400"
                    />

                    <input
                      type="text"
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                      placeholder="Buscar cliente..."
                      className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 transition hover:bg-slate-50"
                  >
                    <Filter size={18} />
                  </button>
                </div>
              </div>

              {/* CARGANDO */}
              {cargando && (
                <div className="flex items-center justify-center gap-3 px-6 py-20">
                  <LoaderCircle
                    size={25}
                    className="animate-spin text-blue-600"
                  />

                  <span className="font-semibold text-slate-500">
                    Cargando clientes...
                  </span>
                </div>
              )}

              {/* ERROR */}
              {!cargando && error && (
                <div className="px-6 py-16 text-center">
                  <TriangleAlert
                    size={40}
                    className="mx-auto text-red-400"
                  />

                  <p className="mt-4 font-bold text-slate-700">
                    Ocurrió un problema
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={cargarClientes}
                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:bg-blue-700"
                  >
                    Intentar nuevamente
                  </button>
                </div>
              )}

              {/* TABLA CLIENTES */}
              {!cargando && !error && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">
                          Cliente
                        </th>

                        <th className="px-6 py-4">
                          Dirección
                        </th>

                        <th className="px-6 py-4">
                          Plan
                        </th>

                        <th className="px-6 py-4">
                          Mensualidad
                        </th>

                        <th className="px-6 py-4">
                          Corte
                        </th>

                        <th className="px-6 py-4">
                          Estado
                        </th>

                        <th className="px-6 py-4"></th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {clientesFiltrados.map((cliente) => (
                        <tr
                          key={cliente.id}
                          className="transition hover:bg-slate-50"
                        >
                          {/* CLIENTE */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold uppercase text-blue-700">
                                {cliente.nombre.charAt(0)}
                              </div>

                              <div>
                                <p className="font-bold">
                                  {cliente.nombre}
                                </p>

                                <p className="text-xs text-slate-500">
                                  {cliente.telefono}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* DIRECCIÓN */}
                          <td className="px-6 py-4 text-sm text-slate-600">
                            {cliente.direccion}
                          </td>

                          {/* PLAN */}
                          <td className="px-6 py-4">
                            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                              {formatearPlan(cliente.plan)}
                            </span>
                          </td>

                          {/* MENSUALIDAD */}
                          <td className="px-6 py-4 font-bold">
                            $
                            {Number(
                              cliente.mensualidad
                            ).toLocaleString("es-MX", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>

                          {/* CORTE */}
                          <td className="px-6 py-4 text-sm text-slate-600">
                            Día {cliente.diaCorte}
                          </td>

                          {/* ESTADO */}
                          <td className="px-6 py-4">
                            <Estado estado={cliente.estado} />
                          </td>

                          {/* OPCIONES */}
                          <td className="px-6 py-4">
                            <Link
  href={`/clientes/${cliente.id}`}
  title="Ver expediente"
  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-blue-600"
>
  <MoreHorizontal size={20} />
</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* SIN CLIENTES */}
                  {clientesFiltrados.length === 0 && (
                    <div className="px-6 py-16 text-center">
                      <Users
                        size={40}
                        className="mx-auto text-slate-300"
                      />

                      <p className="mt-4 font-bold text-slate-700">
                        {busqueda
                          ? "No encontramos clientes"
                          : "Todavía no hay clientes"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {busqueda
                          ? "Intenta realizar otra búsqueda."
                          : "Registra tu primer cliente en SANET."}
                      </p>

                      {!busqueda && (
                        <Link
                          href="/clientes/nuevo"
                          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white transition hover:bg-blue-700"
                        >
                          <UserPlus size={18} />
                          Nuevo cliente
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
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

          <p className="mt-2 text-3xl font-black tracking-tight">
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

function Estado({
  estado,
}: {
  estado: string;
}) {
  const estilo =
    estado === "Activo"
      ? "bg-green-50 text-green-700"
      : estado === "Adeudo"
        ? "bg-orange-50 text-orange-700"
        : estado === "Suspendido"
          ? "bg-red-50 text-red-700"
          : "bg-slate-100 text-slate-700";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${estilo}`}
    >
      {estado}
    </span>
  );
}

function formatearPlan(plan: string) {
  if (plan.toLowerCase().includes("mbps")) {
    return plan;
  }

  return `${plan} Mbps`;
}