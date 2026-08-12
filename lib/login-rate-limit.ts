import crypto from "crypto";

import { prisma } from "./prisma";

const VENTANA_MINUTOS = 15;
const BLOQUEO_MINUTOS = 15;

const MAX_INTENTOS_USUARIO = 5;
const MAX_INTENTOS_IP = 20;

type ClavesLogin = {
  usuario: string;
  ip: string | null;
};

function hashClave(
  tipo: string,
  valor: string
) {
  return crypto
    .createHash("sha256")
    .update(
      `${tipo}:${valor}`
    )
    .digest("hex");
}

function obtenerIp(
  request: Request
) {
  const forwarded =
    request.headers.get(
      "x-forwarded-for"
    );

  if (forwarded) {
    const primeraIp =
      forwarded
        .split(",")[0]
        ?.trim();

    if (primeraIp) {
      return primeraIp;
    }
  }

  const realIp =
    request.headers.get(
      "x-real-ip"
    );

  if (realIp) {
    return realIp.trim();
  }

  const cfIp =
    request.headers.get(
      "cf-connecting-ip"
    );

  if (cfIp) {
    return cfIp.trim();
  }

  return null;
}

export function obtenerClavesLogin(
  request: Request,
  usuario: string
): ClavesLogin {
  const usuarioNormalizado =
    usuario
      .trim()
      .toLowerCase();

  const ip =
    obtenerIp(request);

  return {
    usuario:
      hashClave(
        "usuario",
        usuarioNormalizado
      ),

    ip:
      ip
        ? hashClave(
            "ip",
            ip
          )
        : null,
  };
}

function sumarMinutos(
  fecha: Date,
  minutos: number
) {
  return new Date(
    fecha.getTime() +
      minutos *
        60 *
        1000
  );
}

function minutosEntre(
  inicio: Date,
  fin: Date
) {
  return (
    (fin.getTime() -
      inicio.getTime()) /
    60000
  );
}

async function revisarClave(
  clave: string
) {
  const ahora =
    new Date();

  const registro =
    await prisma.intentoLogin.findUnique({
      where: {
        clave,
      },
    });

  if (!registro) {
    return {
      bloqueado: false,
      segundosRestantes: 0,
    };
  }

  if (
    registro.bloqueadoHasta &&
    registro.bloqueadoHasta >
      ahora
  ) {
    const segundosRestantes =
      Math.max(
        1,
        Math.ceil(
          (
            registro
              .bloqueadoHasta
              .getTime() -
            ahora.getTime()
          ) / 1000
        )
      );

    return {
      bloqueado: true,
      segundosRestantes,
    };
  }

  /*
   * Si terminó el bloqueo
   * o la ventana anterior ya
   * caducó, limpiamos el registro.
   */
  const minutos =
    minutosEntre(
      registro.ventanaInicio,
      ahora
    );

  if (
    registro.bloqueadoHasta ||
    minutos >=
      VENTANA_MINUTOS
  ) {
    await prisma.intentoLogin.delete({
      where: {
        clave,
      },
    });

    return {
      bloqueado: false,
      segundosRestantes: 0,
    };
  }

  return {
    bloqueado: false,
    segundosRestantes: 0,
  };
}

export async function comprobarLimiteLogin(
  claves: ClavesLogin
) {
  const usuario =
    await revisarClave(
      claves.usuario
    );

  if (usuario.bloqueado) {
    return usuario;
  }

  if (claves.ip) {
    const ip =
      await revisarClave(
        claves.ip
      );

    if (ip.bloqueado) {
      return ip;
    }
  }

  return {
    bloqueado: false,
    segundosRestantes: 0,
  };
}

async function registrarFalloClave(
  clave: string,
  limite: number
) {
  const ahora =
    new Date();

  const existente =
    await prisma.intentoLogin.findUnique({
      where: {
        clave,
      },
    });

  /*
   * Primer intento fallido.
   */
  if (!existente) {
    const creado =
      await prisma.intentoLogin.create({
        data: {
          clave,
          intentos: 1,
          ventanaInicio:
            ahora,
        },
      });

    return {
      bloqueado: false,
      intentos:
        creado.intentos,
      segundosRestantes: 0,
    };
  }

  /*
   * Si ya había terminado
   * el bloqueo, reiniciamos.
   */
  if (
    existente.bloqueadoHasta &&
    existente.bloqueadoHasta <=
      ahora
  ) {
    const actualizado =
      await prisma.intentoLogin.update({
        where: {
          clave,
        },

        data: {
          intentos: 1,
          ventanaInicio:
            ahora,
          bloqueadoHasta:
            null,
        },
      });

    return {
      bloqueado: false,
      intentos:
        actualizado.intentos,
      segundosRestantes: 0,
    };
  }

  /*
   * Si por alguna razón se llama
   * estando todavía bloqueado.
   */
  if (
    existente.bloqueadoHasta &&
    existente.bloqueadoHasta >
      ahora
  ) {
    const segundosRestantes =
      Math.max(
        1,
        Math.ceil(
          (
            existente
              .bloqueadoHasta
              .getTime() -
            ahora.getTime()
          ) / 1000
        )
      );

    return {
      bloqueado: true,
      intentos:
        existente.intentos,
      segundosRestantes,
    };
  }

  /*
   * Si la ventana de intentos
   * ya terminó, comenzamos otra.
   */
  const minutos =
    minutosEntre(
      existente.ventanaInicio,
      ahora
    );

  if (
    minutos >=
    VENTANA_MINUTOS
  ) {
    const actualizado =
      await prisma.intentoLogin.update({
        where: {
          clave,
        },

        data: {
          intentos: 1,
          ventanaInicio:
            ahora,
          bloqueadoHasta:
            null,
        },
      });

    return {
      bloqueado: false,
      intentos:
        actualizado.intentos,
      segundosRestantes: 0,
    };
  }

  const nuevosIntentos =
    existente.intentos + 1;

  /*
   * Alcanzó el límite.
   */
  if (
    nuevosIntentos >=
    limite
  ) {
    const bloqueadoHasta =
      sumarMinutos(
        ahora,
        BLOQUEO_MINUTOS
      );

    await prisma.intentoLogin.update({
      where: {
        clave,
      },

      data: {
        intentos:
          nuevosIntentos,
        bloqueadoHasta,
      },
    });

    return {
      bloqueado: true,
      intentos:
        nuevosIntentos,

      segundosRestantes:
        BLOQUEO_MINUTOS *
        60,
    };
  }

  const actualizado =
    await prisma.intentoLogin.update({
      where: {
        clave,
      },

      data: {
        intentos: {
          increment: 1,
        },
      },
    });

  return {
    bloqueado: false,
    intentos:
      actualizado.intentos,
    segundosRestantes: 0,
  };
}

export async function registrarFalloLogin(
  claves: ClavesLogin
) {
  const falloUsuario =
    await registrarFalloClave(
      claves.usuario,
      MAX_INTENTOS_USUARIO
    );

  let falloIp = {
    bloqueado: false,
    intentos: 0,
    segundosRestantes: 0,
  };

  if (claves.ip) {
    falloIp =
      await registrarFalloClave(
        claves.ip,
        MAX_INTENTOS_IP
      );
  }

  if (
    falloUsuario.bloqueado
  ) {
    return falloUsuario;
  }

  if (falloIp.bloqueado) {
    return falloIp;
  }

  return {
    bloqueado: false,
    segundosRestantes: 0,
  };
}

export async function limpiarFallosUsuario(
  claves: ClavesLogin
) {
  /*
   * Cuando el usuario inicia
   * correctamente eliminamos
   * sus fallos por cuenta.
   *
   * No eliminamos los fallos de IP,
   * porque una IP que está atacando
   * varias cuentas debe conservar
   * su historial.
   */
  await prisma.intentoLogin.deleteMany({
    where: {
      clave:
        claves.usuario,
    },
  });
}