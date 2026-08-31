import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

// Load packages/db/.env regardless of the process cwd (http-backend / ws-backend).
config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
	throw new Error(
		"DATABASE_URL is not set. Add it to packages/db/.env",
	);
}

const adapter = new PrismaPg({
	connectionString,
});

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
	globalForPrisma.prisma ||
	new PrismaClient({
		adapter,
	});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
