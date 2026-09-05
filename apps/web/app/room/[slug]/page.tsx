import axios from "axios";
import { notFound } from "next/navigation";
import { BACKEND_URL } from "../../config";
import { ChatRoom } from "../../components/ChatRoom";

async function getRoomId(slug: string) {
	const response = await axios.get(`${BACKEND_URL}/room/${slug}`);
	const room = response.data.room;
	if (!room?.id) {
		notFound();
	}
	return room.id;
}

export default async function ChatRoom1({
	params,
}: {
	params: Promise<{
		slug: string;
	}>;
}) {
	const slug = (await params).slug;
	const roomId = await getRoomId(slug);

	return <ChatRoom id={String(roomId)} />;
}
