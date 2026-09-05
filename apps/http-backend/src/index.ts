import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { JWT_SECRET } from "@repo/backend-common/config";
import { middleware } from "./middleware.js";
import {
	CreateUserSchema,
	SigninSchema,
	CreateRoomSchema,
} from "@repo/common/types";
import { prisma } from "@repo/db";

declare global {
	namespace Express {
		interface Request {
			userId?: string;
		}
	}
}

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (_, res) => {
	res.json({
		message: "Hi there",
	});
});

app.post("/signup", async (req, res) => {
	const data = CreateUserSchema.safeParse(req.body);

	if (!data.success) {
		return res.status(400).json({
			message: "Invalid Inputs",
		});
	}

	const { username, password, name } = data.data;

	try {
		// check if user exists
		const existingUser = await prisma.user.findUnique({
			where: { email: username }, // mapping username -> email
		});

		if (existingUser) {
			return res.status(409).json({
				message: "User already exists",
			});
		}

		// hash password
		const hashedPassword = await bcrypt.hash(password, 10);

		// create user
		const user = await prisma.user.create({
			data: {
				email: username, // mapping here
				password: hashedPassword,
				name,
				photo: "", // required field in your model
			},
		});

		return res.status(201).json({
			message: "User created successfully",
			user: {
				id: user.id,
				username: user.email, // send back as username
				name: user.name,
			},
		});
	} catch (error) {
		return res.status(500).json({
			message: "Something went wrong",
			error,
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

	const user = await prisma.user.findFirst({
		where: {
			email: parsedData.data.username,
		},
	});

	if (!user) {
		res.status(401).json({
			message: "Not Authorized",
		});
		return;
	}

	// verify password
	const isValidPassword = await bcrypt.compare(
		parsedData.data.password,
		user.password,
	);

	if (!isValidPassword) {
		res.status(401).json({
			message: "Not Authorized",
		});
		return;
	}

	const u = user.id;

	const token = jwt.sign(
		{
			userId: user?.id,
		},
		JWT_SECRET,
	);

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

	try {
		const room = await prisma.room.create({
			data: {
				slug: parsedData.data.name,
				adminId: userId,
			},
		});
		// db call

		res.json({
			roomId: room.id,
		});
	} catch (e) {
		res.status(411).json({
			message: "Room already exists with this name",
		});
	}
});

// if someone join the room he need to see the old messages from the db and the new messages via the WEBSOCKET...

app.get("/chat/:roomId", async (req, res) => {
	const roomId = Number(req.params.roomId);
	const messages = await prisma.chat.findMany({
		where: {
			roomId: roomId,
		},
		orderBy: {
			id: "desc",
		},
		take: 50,
	});

	res.json({
		messages,
	});
});

app.get("/room/:slug", async (req, res) => {
	const slug = req.params.slug;
	const room = await prisma.room.findFirst({
		where: {
			slug,
		},
	});

	res.json({
		room,
	});
});

app.listen(3001);
