import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../lib/auth";

const ROLES_PERMITIDOS = [
  "ADMIN",
  "COBRADOR",
];

const METODOS_PERMITIDOS = [
  "Efectivo",
  "Transferencia",
  "Tarjeta",
  "Deposito",
  "Otro",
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
              "No tienes permisos para acceder a pagos",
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
 * CONVERTIR DINERO A CENTAVOS
 *
 * Esto evita errores como:
 * 299.999999999
 */
function aCentavos(
  cantidad: number
) {
  return Math.round(
    cantidad * 100
  );
}

function desdeCentavos(
  centavos: number
) {
  return centavos / 100;
}

/*
 * OBTENER PAGOS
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

    const pagos =
      await prisma.pago.findMany({
        orderBy: {
          fechaPago: "desc",
        },

        include: {
          mensualidad: {
            include: {
              cliente: true,
            },
          },
        },
      });

    const resultado =
      pagos.map(
        (pago) => ({
          ...pago,

          monto:
            Number(
              pago.monto
            ),

          mensualidad: {
            ...pago.mensualidad,

            monto:
              Number(
                pago
                  .mensualidad
                  .monto
              ),

            cliente: {
              ...pago
                .mensualidad
                .cliente,

              mensualidad:
                Number(
                  pago
                    .mensualidad
                    .cliente
                    .mensualidad
                ),
            },
          },
        })
      );

    return NextResponse.json(
      resultado
    );
  } catch (error) {
    console.error(
      "ERROR GET PAGOS:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudieron obtener los pagos",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * REGISTRAR PAGO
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
     * VALIDAR MENSUALIDAD
     */
    const mensualidadId =
      Number(
        datos.mensualidadId
      );

    if (
      !Number.isInteger(
        mensualidadId
      ) ||
      mensualidadId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "La mensualidad no es válida",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VALIDAR MONTO
     */
    const monto =
      Number(
        datos.monto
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
            "El monto debe ser mayor a cero",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * EVITAR MÁS DE
     * DOS DECIMALES
     */
    const montoRedondeado =
      Math.round(
        monto * 100
      ) / 100;

    if (
      Math.abs(
        monto -
          montoRedondeado
      ) > 0.000001
    ) {
      return NextResponse.json(
        {
          error:
            "El monto solo puede tener hasta 2 decimales",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * MÉTODO DE PAGO
     */
    const metodo =
      datos.metodo
        ? String(
            datos.metodo
          ).trim()
        : "Efectivo";

    if (
      !METODOS_PERMITIDOS.includes(
        metodo
      )
    ) {
      return NextResponse.json(
        {
          error:
            "El método de pago no es válido",
        },
        {
          status: 400,
        }
      );
    }

    const referencia =
      datos.referencia
        ? String(
            datos.referencia
          ).trim()
        : null;

    const notas =
      datos.notas
        ? String(
            datos.notas
          ).trim()
        : null;

    /*
     * TRANSACCIÓN SEGURA
     *
     * FOR UPDATE bloquea esta
     * mensualidad mientras se
     * calcula saldo y se registra
     * el pago.
     *
     * Si llegan dos pagos al mismo
     * tiempo, el segundo espera.
     */
    const resultado =
      await prisma.$transaction(
        async (tx) => {
          /*
           * BLOQUEAR LA FILA DE
           * LA MENSUALIDAD
           */
          const bloqueo =
            await tx.$queryRaw<
              Array<{
                id: number;
              }>
            >`
              SELECT id
              FROM mensualidades
              WHERE id = ${mensualidadId}
              FOR UPDATE
            `;

          if (
            bloqueo.length === 0
          ) {
            return {
              ok: false as const,
              status: 404,
              error:
                "Mensualidad no encontrada",
            };
          }

          /*
           * LEER MENSUALIDAD
           * DESPUÉS DEL BLOQUEO
           */
          const mensualidad =
            await tx.mensualidad.findUnique({
              where: {
                id:
                  mensualidadId,
              },
            });

          if (!mensualidad) {
            return {
              ok: false as const,
              status: 404,
              error:
                "Mensualidad no encontrada",
            };
          }

          /*
           * SUMAR PAGOS DENTRO
           * DE LA MISMA TRANSACCIÓN
           */
          const sumaPagos =
            await tx.pago.aggregate({
              where: {
                mensualidadId,
              },

              _sum: {
                monto: true,
              },
            });

          const montoMensualidadCentavos =
            aCentavos(
              Number(
                mensualidad.monto
              )
            );

          const totalPagadoCentavos =
            aCentavos(
              Number(
                sumaPagos
                  ._sum
                  .monto ?? 0
              )
            );

          const pagoCentavos =
            aCentavos(
              montoRedondeado
            );

          const saldoCentavos =
            Math.max(
              montoMensualidadCentavos -
                totalPagadoCentavos,
              0
            );

          /*
           * YA PAGADA
           */
          if (
            saldoCentavos <= 0
          ) {
            return {
              ok: false as const,
              status: 400,
              error:
                "Esta mensualidad ya está pagada",
            };
          }

          /*
           * EVITAR SOBREPAGO
           */
          if (
            pagoCentavos >
            saldoCentavos
          ) {
            return {
              ok: false as const,
              status: 400,

              error:
                `El pago no puede ser mayor al saldo pendiente de ${formatearDinero(
                  desdeCentavos(
                    saldoCentavos
                  )
                )}`,
            };
          }

          const nuevoTotalCentavos =
            totalPagadoCentavos +
            pagoCentavos;

          const nuevoSaldoCentavos =
            Math.max(
              montoMensualidadCentavos -
                nuevoTotalCentavos,
              0
            );

          const nuevoEstado =
            nuevoSaldoCentavos ===
            0
              ? "Pagado"
              : "Parcial";

          /*
           * CREAR PAGO
           */
          const pago =
            await tx.pago.create({
              data: {
                mensualidadId,

                monto:
                  desdeCentavos(
                    pagoCentavos
                  ),

                metodo,

                referencia,

                notas,
              },
            });

          /*
           * ACTUALIZAR ESTADO
           */
          await tx.mensualidad.update({
            where: {
              id:
                mensualidadId,
            },

            data: {
              estado:
                nuevoEstado,
            },
          });

          return {
            ok: true as const,

            pago,

            totalPagado:
              desdeCentavos(
                nuevoTotalCentavos
              ),

            saldoPendiente:
              desdeCentavos(
                nuevoSaldoCentavos
              ),

            estado:
              nuevoEstado,
          };
        }
      );

    /*
     * ERROR DE NEGOCIO
     *
     * No es un error del servidor.
     */
    if (!resultado.ok) {
      return NextResponse.json(
        {
          error:
            resultado.error,
        },
        {
          status:
            resultado.status,
        }
      );
    }

    return NextResponse.json(
      {
        ok: true,

        mensaje:
          "Pago registrado correctamente",

        pago: {
          ...resultado.pago,

          monto:
            Number(
              resultado
                .pago
                .monto
            ),
        },

        totalPagado:
          resultado.totalPagado,

        saldoPendiente:
          resultado.saldoPendiente,

        estado:
          resultado.estado,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "ERROR POST PAGO:",
      error
    );

    /*
     * NO EXPONER
     * error.message
     */
    return NextResponse.json(
      {
        ok: false,

        error:
          "No se pudo registrar el pago",
      },
      {
        status: 500,
      }
    );
  }
}

function formatearDinero(
  cantidad: number
) {
  return Number(
    cantidad || 0
  ).toLocaleString(
    "es-MX",
    {
      style: "currency",
      currency: "MXN",
    }
  );
}