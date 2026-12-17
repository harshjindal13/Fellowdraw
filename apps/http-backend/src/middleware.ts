import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common/config";

export function middleware(req: Request, res: Response, next: NextFunction) {
	const authorization = req.headers["authorization"];
	const token = typeof authorization === "string"
		? authorization.replace(/^Bearer\s+/i, "").trim()
		: "";

	if (!token) {
		return res.status(401).json({ message: "Not Authorized" });
	}

	try {
		const decoded = jwt.verify(token, JWT_SECRET);
		if (typeof decoded === "string" || typeof decoded.userId !== "string") {
			return res.status(401).json({ message: "Not Authorized" });
		}

		req.userId = decoded.userId;
		return next();
	} catch {
		return res.status(401).json({ message: "Not Authorized" });
	}
}
