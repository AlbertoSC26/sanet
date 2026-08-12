import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { prisma } from "../../../../lib/prisma";
import { crearSesion } from "../../../../lib/auth";

import {
  comprobarLimiteLogin,
  limpiarFallosUsuario,
  obtenerClavesLogin,
  registrarFalloLogin,
} from "../../../../lib/login-rate-limit";

function respuestaBloqueado(
  segundos: number
) {
  const minutos =
    Math.max(
      1,
      Math.ceil(
        segundos / 60
      )
    );

  const respuesta =
    NextResponse.json(
      {
        error:
          `Demasiados intentos. Intenta nuevamente en aproximadamente ${minutos} minuto${minutos === 1 ? "" : "s"}.`,
      },
      {
        status: 429,
      }
    );

  respuesta.headers.set(
    "Retry-After",
    String(
      Math.max(
        1,
        segundos
      )
    )
  );

  return respuesta;
}

export async function POST(
  request: Request
) {
  try {
    const datos =
      await request.json();

    const usuario =
      String(
        datos.usuario || ""
      )
        .trim()
        .toLowerCase();

    const password =
      String(
        datos.password || ""
      );

    if (
      !usuario ||
      !password
    ) {
      return NextResponse.json(
        {
          error:
            "Usuario y contraseña son obligatorios",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * GENERAMOS CLAVES HASH.
     *
     * MySQL no guarda directamente
     * el usuario ni la IP en la
     * tabla de intentos.
     */
    const claves =
      obtenerClavesLogin(
        request,
        usuario
      );

    /*
     * REVISAR SI YA ESTÁ BLOQUEADO
     */
    const limite =
      await comprobarLimiteLogin(
        claves
      );

    if (limite.bloqueado) {
      return respuestaBloqueado(
        limite.segundosRestantes
      );
    }

    /*
     * BUSCAR USUARIO
     */
    const usuarioDB =
      await prisma.usuario.findUnique({
        where: {
          usuario,
        },
      });

    /*
     * RESPUESTA GENÉRICA.
     *
     * No revelamos si el usuario
     * existe, está desactivado
     * o la contraseña fue incorrecta.
     */
    if (
      !usuarioDB ||
      !usuarioDB.activo
    ) {
      const fallo =
        await registrarFalloLogin(
          claves
        );

      if (fallo.bloqueado) {
        return respuestaBloqueado(
          fallo.segundosRestantes
        );
      }

      return NextResponse.json(
        {
          error:
            "Usuario o contraseña incorrectos",
        },
        {
          status: 401,
        }
      );
    }

    const passwordValido =
      await bcrypt.compare(
        password,
        usuarioDB.passwordHash
      );

    if (!passwordValido) {
      const fallo =
        await registrarFalloLogin(
          claves
        );

      if (fallo.bloqueado) {
        return respuestaBloqueado(
          fallo.segundosRestantes
        );
      }

      return NextResponse.json(
        {
          error:
            "Usuario o contraseña incorrectos",
        },
        {
          status: 401,
        }
      );
    }

    /*
     * LOGIN CORRECTO:
     * limpiamos fallos del usuario.
     */
    await limpiarFallosUsuario(
      claves
    );

    /*
     * CREAR SESIÓN SEGURA
     */
    await crearSesion(
      usuarioDB.id
    );

    return NextResponse.json({
      ok: true,

      usuario: {
        id:
          usuarioDB.id,

        nombre:
          usuarioDB.nombre,

        usuario:
          usuarioDB.usuario,

        rol:
          usuarioDB.rol,
      },
    });
  } catch (error) {
    console.error(
      "ERROR LOGIN:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo iniciar sesión",
      },
      {
        status: 500,
      }
    );
  }
}