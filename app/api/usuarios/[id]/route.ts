import {
  NextResponse,
} from "next/server";

import bcrypt from "bcryptjs";

import {
  prisma,
} from "../../../../lib/prisma";

import {
  obtenerUsuarioActual,
} from "../../../../lib/auth";

export async function PUT(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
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
            "No tienes permisos",
        },
        {
          status: 403,
        }
      );
    }

    const params =
      await context.params;

    const id = Number(
      params.id
    );

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Usuario no válido",
        },
        {
          status: 400,
        }
      );
    }

    const datos =
      await request.json();

    const usuarioDB =
      await prisma.usuario.findUnique({
        where: {
          id,
        },
      });

    if (!usuarioDB) {
      return NextResponse.json(
        {
          error:
            "Usuario no encontrado",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * Evitamos que el ADMIN
     * desactive su propia cuenta.
     */
    if (
      datos.activo === false &&
      usuarioActual.id === id
    ) {
      return NextResponse.json(
        {
          error:
            "No puedes desactivar tu propia cuenta",
        },
        {
          status: 400,
        }
      );
    }

    const dataActualizar: {
      activo?: boolean;
      rol?: string;
      passwordHash?: string;
    } = {};

    if (
      typeof datos.activo ===
      "boolean"
    ) {
      dataActualizar.activo =
        datos.activo;
    }

    if (datos.rol) {
      const rol = String(
        datos.rol
      ).toUpperCase();

      if (
        rol !== "ADMIN" &&
        rol !== "COBRADOR"
      ) {
        return NextResponse.json(
          {
            error:
              "Rol no válido",
          },
          {
            status: 400,
          }
        );
      }

      if (
        usuarioActual.id ===
          id &&
        rol !== "ADMIN"
      ) {
        return NextResponse.json(
          {
            error:
              "No puedes quitarte tu propio rol de Administrador",
          },
          {
            status: 400,
          }
        );
      }

      dataActualizar.rol =
        rol;
    }

    if (datos.password) {
      const password =
        String(
          datos.password
        );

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

      dataActualizar.passwordHash =
        await bcrypt.hash(
          password,
          12
        );
    }

    const actualizado =
      await prisma.usuario.update({
        where: {
          id,
        },

        data:
          dataActualizar,

        select: {
          id: true,
          nombre: true,
          usuario: true,
          rol: true,
          activo: true,
          actualizadoEn: true,
        },
      });

    return NextResponse.json({
      ok: true,
      mensaje:
        "Usuario actualizado correctamente",
      usuario:
        actualizado,
    });
  } catch (error) {
    console.error(
      "ERROR PUT USUARIO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo actualizar el usuario",
      },
      {
        status: 500,
      }
    );
  }
}