import { WebSocket, WebSocketServer } from "ws";
import jwt, { JwtPayload } from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common/config";
import { prisma } from "@repo/db";

const wss = new WebSocketServer({ port: 8080 });

interface User {
	ws: WebSocket;
	rooms: string[];
	userId: string;
}

const users: User[] = [];

function checkUser(token: string): string | null {
	try {
		const decoded = jwt.verify(token, JWT_SECRET);

		if (typeof decoded == "string") {
			return null;
		}

		if (!decoded || !decoded.userId) {
			return null;
		}

		return decoded.userId;
	} catch (e) {
		return null;
	}
	return null;
}

wss.on("connection", function connection(ws, request) {
	const url = request.url;
	if (!url) {
		return;
	}
	const queryParams = new URLSearchParams(url.split("?")[1]);
	const token = queryParams.get("token") || "";
	const userId = checkUser(token);

	if (userId == null) {
		ws.close();
		return null;
	}

	users.push({
		userId,
		rooms: [],
		ws,
	});

	ws.on("message", async function message(data) {
		let parsedData: {
			type?: string;
			roomId?: string | number;
			room?: string | number;
			message?: string;
		};
		try {
			parsedData = JSON.parse(data.toString());
		} catch {
			ws.send(JSON.stringify({ type: "error", message: "Invalid message" }));
			return;
		}

		if (parsedData.type === "join_room") {
			const user = users.find((x) => x.ws === ws);
			const roomId = String(parsedData.roomId ?? "");
			if (user && roomId && !user.rooms.includes(roomId)) {
				user.rooms.push(roomId);
			}
		}

		if (parsedData.type === "leave_room") {
			const user = users.find((x) => x.ws === ws);
			if (!user) {
				return;
			}
			const roomId = String(parsedData.roomId ?? parsedData.room ?? "");
			user.rooms = user.rooms.filter((room) => room !== roomId);
		}

		if (parsedData.type === "chat") {
			const roomId = String(parsedData.roomId ?? "");
			const message = parsedData.message?.trim();
			const numericRoomId = Number(roomId);
			const user = users.find((x) => x.ws === ws);
			if (!roomId || !Number.isInteger(numericRoomId) || !message || !user?.rooms.includes(roomId)) {
				ws.send(JSON.stringify({ type: "error", message: "Join a room before chatting" }));
				return;
			}

			await prisma.chat.create({
				data: {
					roomId: numericRoomId,
					message,
					userId,
				},
			});

			users.forEach((user) => {
				if (user.rooms.includes(roomId)) {
					user.ws.send(
						JSON.stringify({
							type: "chat",
							message: message,
							roomId,
						}),
					);
				}
			});
		}
	});

	ws.on("close", () => {
		const index = users.findIndex((user) => user.ws === ws);
		if (index !== -1) users.splice(index, 1);
	});
});
