"use client";

import { useEffect, useState } from "react";
import { useSocket } from "../hooks/useSocket";

type ChatMessage = { message: string };

export function ChatRoomClient({
	messages,
	id,
}: {
	messages: ChatMessage[];
	id: string;
}) {
	const [currentMessage, setCurrentMessage] = useState("");
	const [chats, setChats] = useState<ChatMessage[]>(messages);
	const { socket, loading } = useSocket();

	useEffect(() => {
		if (socket && !loading) {
			socket.send(
				JSON.stringify({
					type: "join_room",
					roomId: id,
				}),
			);

			socket.onmessage = (event) => {
				const parsedData = JSON.parse(event.data);
				if (parsedData.type === "chat") {
					setChats((c) => [...c, { message: parsedData.message }]);
				}
			};
		}
	}, [socket, loading, id]);

	return (
		<div>
			{chats.map((m, index) => (
				<div key={index}>{m.message}</div>
			))}

			<input
				type="text"
				value={currentMessage}
				onChange={(e) => {
					setCurrentMessage(e.target.value);
				}}
			/>
			<button
				onClick={() => {
					if (!currentMessage.trim() || !socket) return;
					socket.send(
						JSON.stringify({
							type: "chat",
							roomId: id,
							message: currentMessage,
						}),
					);
					setCurrentMessage("");
				}}
			>
				Send message
			</button>
		</div>
	);
}
