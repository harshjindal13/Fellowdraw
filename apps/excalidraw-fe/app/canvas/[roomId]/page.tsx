"use client";

import initDraw from "@/app/draw";
import { useEffect, useRef } from "react";

export default function Canvas() {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		if (canvasRef.current) return initDraw(canvasRef.current);
	}, []);

	return (
		<main className="h-screen w-screen overflow-hidden bg-white p-4">
			<canvas
				ref={canvasRef}
				className="h-full w-full cursor-crosshair touch-none rounded-lg border"
				aria-label="Collaborative whiteboard canvas"
			/>
		</main>
	);
}
