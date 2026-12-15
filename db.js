import pg from "pg";

const { Pool } = pg;

const dbPool = new Pool({
  host: "localhost",
  user: "postgres",
  database: "Vyson M1",
  password: "postgres123",
  port: 5432, // this is DB port not express port
});

dbPool
  .query("SELECT NOW()")
  .then(() => console.log("Connected to PostgreSQL"))
  .catch((err) => console.error("Database connection error:", err.stack));

export default dbPool;
