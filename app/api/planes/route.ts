import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../lib/auth";

const ROLES_LECTURA = [
  "ADMIN",
  "COBRADOR",
];

async function validarLectura() {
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
    !ROLES_LECTURA.includes(
      usuario.rol
    )
  ) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "No tienes permisos para consultar los planes",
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
              "Solo un administrador puede crear planes",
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
 * OBTENER PLANES
 *
 * ADMIN + COBRADOR
 */
export async function GET() {
  try {
    const acceso =
      await validarLectura();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const planes =
      await prisma.plan.findMany({
        orderBy: {
          velocidad: "asc",
        },
      });

    const resultado =
      planes.map((plan) => ({
        ...plan,

        precio:
          Number(plan.precio),
      }));

    return NextResponse.json(
      resultado
    );
  } catch (error) {
    console.error(
      "ERROR OBTENIENDO PLANES:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudieron obtener los planes",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * CREAR PLAN
 *
 * SOLO ADMIN
 */
export async function POST(
  request: Request
) {
  try {
    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const datos =
      await request.json();

    const nombre =
      String(
        datos.nombre || ""
      ).trim();

    const velocidad =
      Number(datos.velocidad);

    const precio =
      Number(datos.precio);

    if (
      !nombre ||
      datos.velocidad ===
        undefined ||
      datos.precio ===
        undefined
    ) {
      return NextResponse.json(
        {
          error:
            "Nombre, velocidad y precio son obligatorios",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !Number.isFinite(
        velocidad
      ) ||
      velocidad <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "La velocidad debe ser mayor a cero",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !Number.isFinite(precio) ||
      precio <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "El precio debe ser mayor a cero",
        },
        {
          status: 400,
        }
      );
    }

    const descripcion =
      datos.descripcion
        ? String(
            datos.descripcion
          ).trim()
        : null;

    const plan =
      await prisma.plan.create({
        data: {
          nombre,
          velocidad,
          precio,
          descripcion,
          activo: true,
        },
      });

    return NextResponse.json(
      {
        ok: true,

        mensaje:
          "Plan creado correctamente",

        plan: {
          ...plan,

          precio:
            Number(
              plan.precio
            ),
        },
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "ERROR CREANDO PLAN:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo crear el plan",
      },
      {
        status: 500,
      }
    );
  }
}