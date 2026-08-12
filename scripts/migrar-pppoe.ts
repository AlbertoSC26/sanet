import "dotenv/config";

import { prisma } from "../lib/prisma";
import {
  cifrarPasswordPPPoE,
  esPasswordCifrada,
} from "../lib/pppoe-crypto";

async function main() {
  console.log(
    "Iniciando migración de contraseñas PPPoE..."
  );

  const clientes =
    await prisma.cliente.findMany({
      select: {
        id: true,
        nombre: true,
        pppoePassword: true,
      },
    });

  let migradas = 0;
  let omitidas = 0;

  for (const cliente of clientes) {
    const valor =
      cliente.pppoePassword;

    if (!valor) {
      omitidas++;
      continue;
    }

    if (
      esPasswordCifrada(
        valor
      )
    ) {
      console.log(
        `Cliente #${cliente.id}: ya estaba cifrada`
      );

      omitidas++;
      continue;
    }

    const cifrada =
      cifrarPasswordPPPoE(
        valor
      );

    await prisma.cliente.update({
      where: {
        id: cliente.id,
      },

      data: {
        pppoePassword:
          cifrada,
      },
    });

    migradas++;

    console.log(
      `Cliente #${cliente.id}: contraseña migrada`
    );
  }

  console.log("");
  console.log(
    "Migración terminada."
  );
  console.log(
    `Contraseñas cifradas: ${migradas}`
  );
  console.log(
    `Registros omitidos: ${omitidas}`
  );
}

main()
  .catch((error) => {
    console.error(
      "ERROR EN MIGRACIÓN PPPOE:",
      error
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });