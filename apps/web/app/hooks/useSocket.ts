import { useEffect, useState } from "react";
import { WS_URL } from "../config";

export function useSocket() {
	const [loading, setLoading] = useState(true);
	const [socket, setSocket] = useState<WebSocket>();

	useEffect(() => {
		const ws = new WebSocket(`${WS_URL}?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJmYjY4MGZkMy00YjU4LTQxNzMtODQ0OS03ZTFkNjRiOTM5OWQiLCJpYXQiOjE3ODgwNzM5Mjl9.rpkRscYJDrrUwzJ1HCxqAC1h7rXMR4Mqnyj0_jrNZmY`);
		ws.onopen = () => {
			setLoading(false);
			setSocket(ws);
		};
	}, []);

	return {
		socket,
		loading,
	};
}
