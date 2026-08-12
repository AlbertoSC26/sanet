import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../../lib/auth";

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
              "No tienes permisos para consultar pagos",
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

export async function GET(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    /*
     * VALIDAR SESIÓN
     */
    const acceso =
      await validarAcceso();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    /*
     * OBTENER ID
     */
    const params =
      await context.params;

    const id =
      Number(params.id);

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Pago no válido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * BUSCAR PAGO
     */
    const pago =
      await prisma.pago.findUnique({
        where: {
          id,
        },

        include: {
          mensualidad: {
            include: {
              cliente: true,
            },
          },
        },
      });

    if (!pago) {
      return NextResponse.json(
        {
          error:
            "Pago no encontrado",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * NORMALIZAR DECIMALES
     */
    return NextResponse.json({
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
    });
  } catch (error) {
    console.error(
      "ERROR GET PAGO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo obtener el pago",
      },
      {
        status: 500,
      }
    );
  }
}