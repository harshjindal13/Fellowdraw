import { WebSocketServer } from "ws";
import jwt, { JwtPayload } from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common/config";

const wss = new WebSocketServer({ port: 8080 });

wss.on("connection", function connection(ws, request) {
	// passing the authorization header to the url and decoding iiiit!
	const url = request.url;
	if (!url) return;

	const queryParams = new URLSearchParams(url.split("?")[1]);
	const token = queryParams.get("token") || "";
	const decoded = jwt.verify(token, JWT_SECRET);

	// using JwtPayload ensures that the decoded is object
	// JwtPayload TypeScript ko batata hai ki decoded token ke andar object hai aur usme userId jaise fields milenge.

	if (!decoded || !(decoded.userId as JwtPayload).userId) {
		ws.close();
		return;
	}

	// Only if the user authenticated then we let the control reach here

	ws.on("message", function message(data) {
		ws.send("something");
	});
});
