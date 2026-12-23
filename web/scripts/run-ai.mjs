// Starts the AI service with secrets from web/.env.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

process.loadEnvFile(".env");
const win = process.platform === "win32";
const python = `../ai-service/.venv/${win ? "Scripts/python.exe" : "bin/python"}`;
if (!existsSync(python)) throw new Error("Create the AI service virtualenv first (see README.md)");
const child = spawn(python, ["-m", "uvicorn", "app.main:app", "--app-dir", "../ai-service", "--host", "127.0.0.1", "--port", "8000"], { stdio: "inherit" });
child.on("exit", (code) => process.exit(code ?? 1));
