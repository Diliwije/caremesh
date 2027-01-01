import amqp from "amqplib";
import { Server } from "socket.io";
import { Notification } from "./models/Notification.js";

const QUEUE_NAME = "caremesh.notifications";

export async function startRabbitConsumer(io: Server, rabbitUrl: string) {
    const connection = await amqp.connect(rabbitUrl);
    const channel = await connection.createChannel();

    await channel.assertQueue(QUEUE_NAME, { durable: true });
    console.log(`[RabbitMQ] Listening on queue: ${QUEUE_NAME}`);

    channel.consume(QUEUE_NAME, async (msg) => {
        if (!msg) return;

        try {
            const payload = JSON.parse(msg.content.toString());
            // Expected shape: { userId, eventType, message }
            const saved = await Notification.create({
                userId: payload.userId || "broadcast",
                eventType: payload.eventType || "GENERAL",
                message: payload.message || "New update received",
            });

            // Emit live event via Socket.IO
            io.to(saved.userId).emit("notification", saved);
            io.emit("notification:all", saved);

            channel.ack(msg);
        } catch (err) {
            console.error("[RabbitMQ] Error processing message:", err);
            channel.nack(msg, false, false);
        }
    });
}