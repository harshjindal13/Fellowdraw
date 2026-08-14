import express from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common/config";
import { middleware } from "./middleware.js";
import {
	CreateUserSchema,
	SigninSchema,
	CreateRoomSchema,
} from "@repo/common/types";
import { prismaClient } from "@repo/db/client";

declare global {
	namespace Express {
		interface Request {
			userId?: string;
		}
	}
}

const app = express();
app.use(express.json());

app.get("/", (_, res) => {
	res.json({
		message: "Hi there",
	});
});

app.post("/signup", async (req, res) => {
	console.log(req.body);
	const parsedData = CreateUserSchema.safeParse(req.body);
	if (!parsedData.success) {
		console.log(parsedData.error);
		res.json({
			message: "Incorrect inputs",
		});
		return;
	}
	// zod validation

	try {
		const user = await prismaClient.user.create({
			data: {
				email: parsedData.data?.username,
				// todo: hash the password using the bcrypt lib
				password: parsedData.data.password,
				name: parsedData.data.name
			},
		});
		res.json({
			userId: user.id,
		});
	} catch (e) {
		res.status(411).json({
			message: "User already exists with this username",
		});
	}
});

app.post("/signin", async (req, res) => {
	const parsedData = SigninSchema.safeParse(req.body);
	if (!parsedData.success) {
		res.json({
			message: "Incorrect inputs",
		});
		return;
	}

	const user = await prismaClient.user.findFirst({
		where: {
			email: parsedData.data.username,
			password: parsedData.data.password,
		},
	});

	if (!user) {
		res.status(401).json({
			message: "Not Authorized",
		});
		return;
	}

	const u = user.id;

	const token = jwt.sign({
			userId: user?.id
		},JWT_SECRET);

	res.json({
		token,
	});
});

app.post("/room", middleware, async (req, res) => {
	const parsedData = CreateRoomSchema.safeParse(req.body);
	if (!parsedData.success) {
		res.json({
			message: "Incorrect inputs",
		});
		return;
	}

	const userId = req.userId;
	if (!userId) {
		res.status(401).json({
			message: "Not Authorized",
		});
		return;
	}

	await prismaClient.room.create({
		data: {
			slug: parsedData.data.name,
			adminId: userId,
		},
	});
	// db call

	res.json({
		roomId: 123,
	});
});

app.listen(3001);
