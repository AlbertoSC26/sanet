import crypto from "crypto";

const PREFIJO = "sanet-v1";

function obtenerClave() {
  const claveBase64 =
    process.env.PPPOE_ENCRYPTION_KEY;

  if (!claveBase64) {
    throw new Error(
      "Falta PPPOE_ENCRYPTION_KEY"
    );
  }

  const clave =
    Buffer.from(
      claveBase64,
      "base64"
    );

  if (clave.length !== 32) {
    throw new Error(
      "PPPOE_ENCRYPTION_KEY debe contener exactamente 32 bytes"
    );
  }

  return clave;
}

export function esPasswordCifrada(
  valor: string | null | undefined
) {
  if (!valor) {
    return false;
  }

  return valor.startsWith(
    `${PREFIJO}:`
  );
}

export function cifrarPasswordPPPoE(
  password: string
) {
  const texto =
    password.trim();

  if (!texto) {
    return "";
  }

  const clave =
    obtenerClave();

  const iv =
    crypto.randomBytes(12);

  const cipher =
    crypto.createCipheriv(
      "aes-256-gcm",
      clave,
      iv
    );

  const cifrado =
    Buffer.concat([
      cipher.update(
        texto,
        "utf8"
      ),
      cipher.final(),
    ]);

  const tag =
    cipher.getAuthTag();

  return [
    PREFIJO,
    iv.toString("base64url"),
    tag.toString("base64url"),
    cifrado.toString("base64url"),
  ].join(":");
}

export function descifrarPasswordPPPoE(
  valor: string
) {
  if (!valor) {
    return "";
  }

  /*
   * Compatibilidad temporal con
   * registros antiguos en texto plano.
   */
  if (
    !esPasswordCifrada(valor)
  ) {
    return valor;
  }

  const partes =
    valor.split(":");

  if (
    partes.length !== 4 ||
    partes[0] !== PREFIJO
  ) {
    throw new Error(
      "Formato de contraseña PPPoE no válido"
    );
  }

  const iv =
    Buffer.from(
      partes[1],
      "base64url"
    );

  const tag =
    Buffer.from(
      partes[2],
      "base64url"
    );

  const datos =
    Buffer.from(
      partes[3],
      "base64url"
    );

  const clave =
    obtenerClave();

  const decipher =
    crypto.createDecipheriv(
      "aes-256-gcm",
      clave,
      iv
    );

  decipher.setAuthTag(
    tag
  );

  const descifrado =
    Buffer.concat([
      decipher.update(
        datos
      ),
      decipher.final(),
    ]);

  return descifrado.toString(
    "utf8"
  );
}