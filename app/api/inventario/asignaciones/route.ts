import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../../lib/auth";

async function validarAdmin() {
  const usuario =
    await obtenerUsuarioActual();

  if (!usuario) {
    return {
      permitido: false as const,
      respuesta: NextResponse.json(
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

  if (usuario.rol !== "ADMIN") {
    return {
      permitido: false as const,
      respuesta: NextResponse.json(
        {
          error:
            "No tienes permisos para consultar asignaciones",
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

export async function GET() {
  try {
    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const asignaciones =
      await prisma.inventarioAsignacion.findMany({
        orderBy: {
          fechaAsignacion:
            "desc",
        },

        include: {
          inventario: true,
          cliente: true,
        },
      });

    return NextResponse.json(
      asignaciones
    );
  } catch (error) {
    console.error(
      "ERROR GET ASIGNACIONES:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudieron obtener las asignaciones",
      },
      {
        status: 500,
      }
    );
  }
}