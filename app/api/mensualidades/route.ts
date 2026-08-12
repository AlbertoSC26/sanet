import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../lib/auth";

const ROLES_PERMITIDOS = [
  "ADMIN",
  "COBRADOR",
];

async function validarAcceso() {
  const usuario =
    await obtenerUsuarioActual();

  if (!usuario) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "Debes iniciar sesión para continuar",
          },
          {
            status: 401,
          }
        ),
    };
  }

  if (
    !ROLES_PERMITIDOS.includes(
      usuario.rol
    )
  ) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "No tienes permisos para acceder a cobranza",
          },
          {
            status: 403,
          }
        ),
    };
  }

  return {
    permitido: true as const,
    usuario,
  };
}

/*
 * OBTENER MENSUALIDADES
 *
 * ADMIN + COBRADOR
 */
export async function GET() {
  try {
    const acceso =
      await validarAcceso();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const mensualidades =
      await prisma.mensualidad.findMany({
        orderBy: {
          fechaVencimiento: "desc",
        },

        include: {
          cliente: true,
          pagos: true,
        },
      });

    const resultado =
      mensualidades.map(
        (mensualidad) => {
          const monto =
            Number(
              mensualidad.monto
            );

          const totalPagado =
            mensualidad.pagos.reduce(
              (
                total,
                pago
              ) =>
                total +
                Number(
                  pago.monto
                ),
              0
            );

          return {
            ...mensualidad,

            monto,

            cliente: {
              ...mensualidad.cliente,

              mensualidad:
                Number(
                  mensualidad
                    .cliente
                    .mensualidad
                ),
            },

            pagos:
              mensualidad.pagos.map(
                (pago) => ({
                  ...pago,

                  monto:
                    Number(
                      pago.monto
                    ),
                })
              ),

            totalPagado,

            saldoPendiente:
              Math.max(
                monto -
                  totalPagado,
                0
              ),
          };
        }
      );

    return NextResponse.json(
      resultado
    );
  } catch (error) {
    console.error(
      "ERROR GET MENSUALIDADES:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudieron obtener las mensualidades",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * CREAR MENSUALIDAD
 *
 * ADMIN + COBRADOR
 */
export async function POST(
  request: Request
) {
  try {
    const acceso =
      await validarAcceso();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const datos =
      await request.json();

    /*
     * VALIDAR CLIENTE
     */
    const clienteId =
      Number(
        datos.clienteId
      );

    if (
      !Number.isInteger(
        clienteId
      ) ||
      clienteId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "El cliente seleccionado no es válido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VALIDAR PERIODO
     */
    const periodo =
      String(
        datos.periodo || ""
      ).trim();

    if (!periodo) {
      return NextResponse.json(
        {
          error:
            "El periodo es obligatorio",
        },
        {
          status: 400,
        }
      );
    }

    const formatoPeriodo =
      /^\d{4}-(0[1-9]|1[0-2])$/;

    if (
      !formatoPeriodo.test(
        periodo
      )
    ) {
      return NextResponse.json(
        {
          error:
            "El periodo debe tener formato YYYY-MM",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VALIDAR FECHA DE VENCIMIENTO
     */
    const fechaTexto =
      String(
        datos.fechaVencimiento ||
          ""
      ).trim();

    if (!fechaTexto) {
      return NextResponse.json(
        {
          error:
            "La fecha de vencimiento es obligatoria",
        },
        {
          status: 400,
        }
      );
    }

    const fechaVencimiento =
      new Date(
        `${fechaTexto}T12:00:00`
      );

    if (
      Number.isNaN(
        fechaVencimiento.getTime()
      )
    ) {
      return NextResponse.json(
        {
          error:
            "La fecha de vencimiento no es válida",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * BUSCAR CLIENTE
     */
    const cliente =
      await prisma.cliente.findUnique({
        where: {
          id: clienteId,
        },
      });

    if (!cliente) {
      return NextResponse.json(
        {
          error:
            "Cliente no encontrado",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * EVITAR DUPLICADOS
     */
    const mensualidadExistente =
      await prisma.mensualidad.findFirst({
        where: {
          clienteId,
          periodo,
        },
      });

    if (
      mensualidadExistente
    ) {
      return NextResponse.json(
        {
          error:
            "Este cliente ya tiene una mensualidad registrada para ese periodo",
        },
        {
          status: 409,
        }
      );
    }

    /*
     * TOMAR MONTO DESDE
     * LA MENSUALIDAD REAL
     * DEL CLIENTE
     */
    const monto =
      Number(
        cliente.mensualidad
      );

    if (
      !Number.isFinite(
        monto
      ) ||
      monto <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "La mensualidad del cliente no es válida",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * CREAR MENSUALIDAD
     */
    const mensualidad =
      await prisma.mensualidad.create({
        data: {
          clienteId,

          periodo,

          monto,

          fechaVencimiento,

          estado:
            "Pendiente",
        },

        include: {
          cliente: true,
          pagos: true,
        },
      });

    return NextResponse.json(
      {
        ok: true,

        mensaje:
          "Mensualidad creada correctamente",

        mensualidad: {
          ...mensualidad,

          monto:
            Number(
              mensualidad.monto
            ),

          cliente: {
            ...mensualidad.cliente,

            mensualidad:
              Number(
                mensualidad
                  .cliente
                  .mensualidad
              ),
          },

          pagos: [],

          totalPagado: 0,

          saldoPendiente:
            Number(
              mensualidad.monto
            ),
        },
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "ERROR POST MENSUALIDAD:",
      error
    );

    const mensaje =
      error instanceof Error
        ? error.message
        : "Error desconocido";

    return NextResponse.json(
      {
        ok: false,

        error:
          "No se pudo crear la mensualidad",

        detalle:
          mensaje,
      },
      {
        status: 500,
      }
    );
  }
}