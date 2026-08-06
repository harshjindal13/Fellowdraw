import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./config";

export function middleware (req: Request, res: Response, next: NextFunction) {
  const token = req.headers["authorization"] ?? "";

  const decoded = jwt.verify(token, JWT_SECRET);

  if (decoded.userId) {
    // @ts-ignore: todo fix this??? How can you update the structure of the request object in express (find the fix and fix it)
    req.userId = decoded.userId;
    next();
  } else {
    res.status(403).json({
      message: "Unauthorized"
    })
  }
}