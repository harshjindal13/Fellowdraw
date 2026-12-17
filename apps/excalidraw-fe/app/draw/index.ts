type Rectangle = {
	startX: number;
	startY: number;
	endX: number;
	endY: number;
};

type SelectionHandle = "nw" | "ne" | "sw" | "se";
type Point = { x: number; y: number };
type Interaction =
	| { kind: "draw" }
	| {
			kind: "move";
			shape: Rectangle;
			pointerX: number;
			pointerY: number;
			startX: number;
			startY: number;
			endX: number;
			endY: number;
	  }
	| { kind: "resize"; shape: Rectangle; fixedX: number; fixedY: number };

export default function initDraw(canvas: HTMLCanvasElement) {
	const ctx = canvas.getContext("2d");
	if (!ctx) return;

	const rectangles: Rectangle[] = [];
	let draft: Rectangle | null = null;
	let selected: Rectangle | null = null;
	let interaction: Interaction | null = null;
	let zoom = 1;
	let offsetX = 0;
	let offsetY = 0;
	const previousCursor = canvas.style.cursor;

	function resizeCanvas() {
		const rect = canvas.getBoundingClientRect();
		const dpr = window.devicePixelRatio || 1;
		canvas.width = Math.max(1, Math.round(rect.width * dpr));
		canvas.height = Math.max(1, Math.round(rect.height * dpr));
		redraw();
	}

	function point(event: PointerEvent) {
		const rect = canvas.getBoundingClientRect();
		return {
			x: (event.clientX - rect.left - offsetX) / zoom,
			y: (event.clientY - rect.top - offsetY) / zoom,
		};
	}

	function getBounds(shape: Rectangle) {
		return {
			left: Math.min(shape.startX, shape.endX),
			top: Math.min(shape.startY, shape.endY),
			right: Math.max(shape.startX, shape.endX),
			bottom: Math.max(shape.startY, shape.endY),
		};
	}

	function getHandles(shape: Rectangle): Record<SelectionHandle, Point> {
		const { left, top, right, bottom } = getBounds(shape);
		return {
			nw: { x: left, y: top },
			ne: { x: right, y: top },
			sw: { x: left, y: bottom },
			se: { x: right, y: bottom },
		};
	}

	function findHandle(position: Point, shape: Rectangle): SelectionHandle | null {
		const threshold = 8 / zoom;
		const handles = getHandles(shape);
		return (
			(Object.keys(handles) as SelectionHandle[]).find((handle) => {
				const point = handles[handle];
				return (
					Math.abs(point.x - position.x) <= threshold &&
					Math.abs(point.y - position.y) <= threshold
				);
			}) ?? null
		);
	}

	function findShape(position: Point): Rectangle | null {
		return (
			[...rectangles].reverse().find((shape) => {
				const { left, top, right, bottom } = getBounds(shape);
				return (
					position.x >= left &&
					position.x <= right &&
					position.y >= top &&
					position.y <= bottom
				);
			}) ?? null
		);
	}

	function updateCursor(position: Point) {
		if (selected) {
			const handle = findHandle(position, selected);
			if (handle === "nw" || handle === "se") {
				canvas.style.cursor = "nwse-resize";
				return;
			}
			if (handle === "ne" || handle === "sw") {
				canvas.style.cursor = "nesw-resize";
				return;
			}
		}
		canvas.style.cursor = findShape(position) ? "move" : "crosshair";
	}

	function redraw() {
		if (!ctx) return;
		const dpr = window.devicePixelRatio || 1;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * offsetX, dpr * offsetY);
		ctx.strokeStyle = "#111827";
		ctx.lineWidth = 2;
		ctx.lineCap = "round";

		for (const shape of [...rectangles, ...(draft ? [draft] : [])]) {
			ctx.strokeRect(
				shape.startX,
				shape.startY,
				shape.endX - shape.startX,
				shape.endY - shape.startY,
			);
		}

		if (selected) {
			const { left, top, right, bottom } = getBounds(selected);
			const screenLeft = left * zoom + offsetX;
			const screenTop = top * zoom + offsetY;
			const screenRight = right * zoom + offsetX;
			const screenBottom = bottom * zoom + offsetY;
			const handleSize = 8;

			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.strokeStyle = "#2563eb";
			ctx.lineWidth = 1;
			ctx.strokeRect(
				screenLeft,
				screenTop,
				screenRight - screenLeft,
				screenBottom - screenTop,
			);
			ctx.fillStyle = "#ffffff";
			ctx.strokeStyle = "#2563eb";
			for (const handle of Object.values(getHandles(selected))) {
				const x = handle.x * zoom + offsetX - handleSize / 2;
				const y = handle.y * zoom + offsetY - handleSize / 2;
				ctx.fillRect(x, y, handleSize, handleSize);
				ctx.strokeRect(x, y, handleSize, handleSize);
			}
		}
	}

	function onWheel(event: WheelEvent) {
		event.preventDefault();
		const rect = canvas.getBoundingClientRect();
		const pointerX = event.clientX - rect.left;
		const pointerY = event.clientY - rect.top;
		const worldX = (pointerX - offsetX) / zoom;
		const worldY = (pointerY - offsetY) / zoom;
		const nextZoom = Math.min(10, Math.max(0.1, zoom * Math.exp(-event.deltaY * 0.001)));

		offsetX = pointerX - worldX * nextZoom;
		offsetY = pointerY - worldY * nextZoom;
		zoom = nextZoom;
		redraw();
	}

	function onPointerDown(event: PointerEvent) {
		if (event.button !== 0) return;
		const position = point(event);
		const handle = selected ? findHandle(position, selected) : null;

		if (selected && handle) {
			const bounds = getBounds(selected);
			const fixedX = handle === "nw" || handle === "sw" ? bounds.right : bounds.left;
			const fixedY = handle === "nw" || handle === "ne" ? bounds.bottom : bounds.top;
			interaction = { kind: "resize", shape: selected, fixedX, fixedY };
		} else {
			const shape = findShape(position);
			if (shape) {
				selected = shape;
				interaction = {
					kind: "move",
					shape,
					pointerX: position.x,
					pointerY: position.y,
					startX: shape.startX,
					startY: shape.startY,
					endX: shape.endX,
					endY: shape.endY,
				};
			} else {
				selected = null;
				draft = {
					startX: position.x,
					startY: position.y,
					endX: position.x,
					endY: position.y,
				};
				interaction = { kind: "draw" };
			}
		}

		canvas.setPointerCapture(event.pointerId);
		redraw();
	}

	function onPointerMove(event: PointerEvent) {
		const position = point(event);
		if (!interaction) {
			updateCursor(position);
			return;
		}

		if (interaction.kind === "draw" && draft) {
			draft.endX = position.x;
			draft.endY = position.y;
		} else if (interaction.kind === "move") {
			const deltaX = position.x - interaction.pointerX;
			const deltaY = position.y - interaction.pointerY;
			interaction.shape.startX = interaction.startX + deltaX;
			interaction.shape.startY = interaction.startY + deltaY;
			interaction.shape.endX = interaction.endX + deltaX;
			interaction.shape.endY = interaction.endY + deltaY;
		} else if (interaction.kind === "resize") {
			interaction.shape.startX = Math.min(interaction.fixedX, position.x);
			interaction.shape.endX = Math.max(interaction.fixedX, position.x);
			interaction.shape.startY = Math.min(interaction.fixedY, position.y);
			interaction.shape.endY = Math.max(interaction.fixedY, position.y);
		}
		redraw();
	}

	function onPointerUp(event: PointerEvent) {
		if (interaction?.kind === "draw" && draft) {
			const position = point(event);
			draft.endX = position.x;
			draft.endY = position.y;
			if (
				Math.abs(draft.endX - draft.startX) > 2 ||
				Math.abs(draft.endY - draft.startY) > 2
			) {
				rectangles.push(draft);
				selected = draft;
			}
		}
		draft = null;
		interaction = null;
		if (canvas.hasPointerCapture(event.pointerId)) {
			canvas.releasePointerCapture(event.pointerId);
		}
		updateCursor(point(event));
		redraw();
	}

	canvas.addEventListener("pointerdown", onPointerDown);
	canvas.addEventListener("pointermove", onPointerMove);
	canvas.addEventListener("pointerup", onPointerUp);
	canvas.addEventListener("pointercancel", onPointerUp);
	canvas.addEventListener("wheel", onWheel, { passive: false });

	const resizeObserver = new ResizeObserver(resizeCanvas);
	resizeObserver.observe(canvas);
	resizeCanvas();

	return () => {
		resizeObserver.disconnect();
		canvas.removeEventListener("pointerdown", onPointerDown);
		canvas.removeEventListener("pointermove", onPointerMove);
		canvas.removeEventListener("pointerup", onPointerUp);
		canvas.removeEventListener("pointercancel", onPointerUp);
		canvas.removeEventListener("wheel", onWheel);
		canvas.style.cursor = previousCursor;
	};
}
