import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../../../../lib/auth";

async function validarAdmin() {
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
    usuario.rol !== "ADMIN"
  ) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "No tienes permisos para retirar equipos",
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

export async function POST(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    void request;

    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const params =
      await context.params;

    const id =
      Number(
        params.id
      );

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Asignación no válida",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * TRANSACCIÓN SEGURA
     *
     * Primero bloqueamos la fila
     * de la asignación.
     *
     * Eso evita que dos solicitudes
     * puedan retirarla al mismo tiempo.
     */
    const resultado =
      await prisma.$transaction(
        async (tx) => {
          const bloqueoAsignacion =
            await tx.$queryRaw<
              Array<{
                id: number;
              }>
            >`
              SELECT id
              FROM inventario_asignaciones
              WHERE id = ${id}
              FOR UPDATE
            `;

          if (
            bloqueoAsignacion.length ===
            0
          ) {
            return {
              ok: false as const,
              status: 404,
              error:
                "Asignación no encontrada",
            };
          }

          /*
           * LEER ASIGNACIÓN
           * DESPUÉS DEL BLOQUEO
           */
          const asignacion =
            await tx.inventarioAsignacion.findUnique({
              where: {
                id,
              },

              include: {
                cliente: {
                  select: {
                    id: true,
                    nombre: true,
                  },
                },
              },
            });

          if (!asignacion) {
            return {
              ok: false as const,
              status: 404,
              error:
                "Asignación no encontrada",
            };
          }

          /*
           * IDEMPOTENCIA:
           *
           * si ya fue retirada,
           * no devolvemos stock otra vez.
           */
          if (
            asignacion.estado ===
            "RETIRADO"
          ) {
            return {
              ok: false as const,
              status: 400,
              error:
                "Este equipo ya fue retirado",
            };
          }

          /*
           * AHORA BLOQUEAMOS
           * EL ITEM DE INVENTARIO.
           *
           * Importante mantener
           * siempre este orden:
           *
           * asignación -> inventario
           */
          const bloqueoInventario =
            await tx.$queryRaw<
              Array<{
                id: number;
              }>
            >`
              SELECT id
              FROM inventario_items
              WHERE id = ${asignacion.inventarioId}
              FOR UPDATE
            `;

          if (
            bloqueoInventario.length ===
            0
          ) {
            return {
              ok: false as const,
              status: 404,
              error:
                "El equipo de inventario ya no existe",
            };
          }

          /*
           * LEER STOCK ACTUAL
           * DESPUÉS DEL BLOQUEO
           */
          const item =
            await tx.inventarioItem.findUnique({
              where: {
                id:
                  asignacion.inventarioId,
              },
            });

          if (!item) {
            return {
              ok: false as const,
              status: 404,
              error:
                "El equipo de inventario ya no existe",
            };
          }

          const cantidadRegresada =
            asignacion.cantidad;

          const nuevaCantidad =
            item.cantidad +
            cantidadRegresada;

          /*
           * MARCAR COMO RETIRADO
           */
          const asignacionActualizada =
            await tx.inventarioAsignacion.update({
              where: {
                id,
              },

              data: {
                estado:
                  "RETIRADO",

                fechaRetiro:
                  new Date(),
              },
            });

          /*
           * DEVOLVER STOCK
           */
          const itemActualizado =
            await tx.inventarioItem.update({
              where: {
                id:
                  asignacion.inventarioId,
              },

              data: {
                cantidad:
                  nuevaCantidad,

                estado:
                  "Disponible",
              },
            });

          /*
           * REGISTRAR MOVIMIENTO
           */
          await tx.inventarioMovimiento.create({
            data: {
              inventarioId:
                asignacion.inventarioId,

              tipo:
                "ENTRADA",

              cantidad:
                cantidadRegresada,

              motivo:
                `Equipo retirado del cliente ${asignacion.cliente.nombre}`,

              usuarioId:
                acceso.usuario.id,
            },
          });

          return {
            ok: true as const,

            asignacion:
              asignacionActualizada,

            item:
              itemActualizado,
          };
        }
      );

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

    return NextResponse.json({
      ok: true,

      mensaje:
        "Equipo retirado correctamente",

      asignacion:
        resultado.asignacion,

      item:
        resultado.item,
    });
  } catch (error) {
    console.error(
      "ERROR RETIRANDO EQUIPO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo retirar el equipo",
      },
      {
        status: 500,
      }
    );
  }
}