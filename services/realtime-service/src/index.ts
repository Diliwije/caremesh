import express from "express";
import http from "http";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { Server } from "socket.io";
import { Notification } from "./models/Notification.js";
import { startRabbitConsumer } from "./rabbitmq.js";

dotenv.config({ path: "../../.env" });

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" },
});

io.on("connection", (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    socket.on("join", (userId: string) => {
        socket.join(userId);
        console.log(`[Socket.IO] ${socket.id} joined room ${userId}`);
    });

    socket.on("disconnect", () => {
        console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
});

// Health endpoint
app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "realtime-service" });
});

// Get notifications for a user
app.get("/api/notifications/:userId", async (req, res) => {
    const items = await Notification.find({ userId: req.params.userId })
        .sort({ createdAt: -1 })
        .limit(20);
    res.json(items);
});

const PORT = process.env.REALTIME_PORT || 3001;
const MONGO_URI =
    process.env.MONGO_URI ||
    `mongodb://${process.env.MONGO_INITDB_ROOT_USERNAME}:${process.env.MONGO_INITDB_ROOT_PASSWORD}@localhost:27017/caremesh_realtime?authSource=admin`;
const RABBIT_URL =
    process.env.RABBIT_URL ||
    `amqp://${process.env.RABBITMQ_DEFAULT_USER}:${process.env.RABBITMQ_DEFAULT_PASS}@localhost:5672`;

async function bootstrap() {
    await mongoose.connect(MONGO_URI);
    console.log("[MongoDB] Connected");

    await startRabbitConsumer(io, RABBIT_URL);

    server.listen(PORT, () => {
        console.log(`[Realtime Service] Running on http://localhost:${PORT}`);
    });
}

bootstrap().catch((err) => {
    console.error("Failed to start realtime-service:", err);
    process.exit(1);
});