
const { Pool } = require("pg");
const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, "../.env"),
});

require("dotenv").config({
  path: path.join(__dirname, "../../.env.local"),
});

// Use Neon when DATABASE_URL is available.
// Otherwise, use the existing local PostgreSQL configuration.
const connectionString = process.env.DATABASE_URL;

const pool = connectionString
  ? new Pool({
      connectionString,
      ssl: {
        rejectUnauthorized: false,
      },
    })
  : new Pool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });

pool.connect()
  .then((client) => {
    console.log("PostgreSQL Database Connected Successfully!");
    client.release();
  })
  .catch((error) => {
    console.error("Database Connection Failed:", error.message);
  });

module.exports = pool;
