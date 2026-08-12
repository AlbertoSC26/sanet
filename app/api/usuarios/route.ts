import {
  NextResponse,
} from "next/server";

import bcrypt from "bcryptjs";

import {
  prisma,
} from "../../../lib/prisma";

import {
  obtenerUsuarioActual,
} from "../../../lib/auth";

export async function GET() {
  try {
    const usuarioActual =
      await obtenerUsuarioActual();

    if (!usuarioActual) {
      return NextResponse.json(
        {
          error:
            "No autenticado",
        },
        {
          status: 401,
        }
      );
    }

    if (
      usuarioActual.rol !==
      "ADMIN"
    ) {
      return NextResponse.json(
        {
          error:
            "No tienes permisos para ver los usuarios",
        },
        {
          status: 403,
        }
      );
    }

    const usuarios =
      await prisma.usuario.findMany({
        orderBy: {
          creadoEn: "desc",
        },

        select: {
          id: true,
          nombre: true,
          usuario: true,
          rol: true,
          activo: true,
          creadoEn: true,
          actualizadoEn: true,
        },
      });

    return NextResponse.json(
      usuarios
    );
  } catch (error) {
    console.error(
      "ERROR GET USUARIOS:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudieron obtener los usuarios",
      },
      {
        status: 500,
      }
    );
  }
}

export async function POST(
  request: Request
) {
  try {
    const usuarioActual =
      await obtenerUsuarioActual();

    if (!usuarioActual) {
      return NextResponse.json(
        {
          error:
            "No autenticado",
        },
        {
          status: 401,
        }
      );
    }

    if (
      usuarioActual.rol !==
      "ADMIN"
    ) {
      return NextResponse.json(
        {
          error:
            "No tienes permisos para crear usuarios",
        },
        {
          status: 403,
        }
      );
    }

    const datos =
      await request.json();

    const nombre = String(
      datos.nombre || ""
    ).trim();

    const usuario = String(
      datos.usuario || ""
    )
      .trim()
      .toLowerCase();

    const password = String(
      datos.password || ""
    );

    const rol = String(
      datos.rol || ""
    ).toUpperCase();

    if (
      !nombre ||
      !usuario ||
      !password ||
      !rol
    ) {
      return NextResponse.json(
        {
          error:
            "Todos los campos son obligatorios",
        },
        {
          status: 400,
        }
      );
    }

    if (
      rol !== "ADMIN" &&
      rol !== "COBRADOR"
    ) {
      return NextResponse.json(
        {
          error:
            "El rol seleccionado no es válido",
        },
        {
          status: 400,
        }
      );
    }

    if (
      password.length < 8
    ) {
      return NextResponse.json(
        {
          error:
            "La contraseña debe tener al menos 8 caracteres",
        },
        {
          status: 400,
        }
      );
    }

    const usuarioExistente =
      await prisma.usuario.findUnique({
        where: {
          usuario,
        },
      });

    if (usuarioExistente) {
      return NextResponse.json(
        {
          error:
            "Ese nombre de usuario ya existe",
        },
        {
          status: 409,
        }
      );
    }

    const passwordHash =
      await bcrypt.hash(
        password,
        12
      );

    const nuevoUsuario =
      await prisma.usuario.create({
        data: {
          nombre,
          usuario,
          passwordHash,
          rol,
          activo: true,
        },

        select: {
          id: true,
          nombre: true,
          usuario: true,
          rol: true,
          activo: true,
          creadoEn: true,
        },
      });

    return NextResponse.json(
      {
        ok: true,
        mensaje:
          "Usuario creado correctamente",
        usuario:
          nuevoUsuario,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "ERROR POST USUARIO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo crear el usuario",
      },
      {
        status: 500,
      }
    );
  }
}