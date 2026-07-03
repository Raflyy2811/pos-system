import dotenv from "dotenv";
dotenv.config();

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT) || 3000,
  HOST: process.env.HOST || "0.0.0.0",

  DATABASE_URL: process.env.DATABASE_URL,

  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "8h",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "30d",

  BCRYPT_ROUNDS: parseInt(process.env.BCRYPT_ROUNDS) || 12,

  isDev: process.env.NODE_ENV === "development",
  isProd: process.env.NODE_ENV === "production",
};

// Validasi env wajib ada
const required = ["DATABASE_URL", "JWT_SECRET", "JWT_REFRESH_SECRET"];
for (const key of required) {
  if (!env[key]) {
    throw new Error(`Environment variable ${key} is required`);
  }
}

export default env;
