import bcrypt from "bcryptjs";
import mariadb from "mariadb";
import "dotenv/config";

const nombre = "Alberto";
const usuario = "alberto";

const password = process.env.ADMIN_PASSWORD;

if (!password) {
  console.error("Falta ADMIN_PASSWORD en .env");
  process.exit(1);
}

const pool = mariadb.createPool({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT || 3306),
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  connectionLimit: 1,
});

let conexion;

try {
  conexion = await pool.getConnection();

  const passwordHash = await bcrypt.hash(password, 12);

  const existentes = await conexion.query(
    `
    SELECT id
    FROM usuarios
    WHERE usuario = ?
    LIMIT 1
    `,
    [usuario]
  );

  if (existentes.length > 0) {
    await conexion.query(
      `
      UPDATE usuarios
      SET
        nombre = ?,
        passwordHash = ?,
        rol = 'ADMIN',
        activo = 1
      WHERE usuario = ?
      `,
      [nombre, passwordHash, usuario]
    );

    console.log("Administrador actualizado.");
  } else {
    await conexion.query(
      `
      INSERT INTO usuarios
      (
        nombre,
        usuario,
        passwordHash,
        rol,
        activo
      )
      VALUES (?, ?, ?, 'ADMIN', 1)
      `,
      [nombre, usuario, passwordHash]
    );

    console.log("Administrador creado.");
  }
} catch (error) {
  console.error("ERROR CREANDO ADMIN:", error);
} finally {
  if (conexion) {
    conexion.release();
  }

  await pool.end();
}