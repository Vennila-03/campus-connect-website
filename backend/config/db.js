const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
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