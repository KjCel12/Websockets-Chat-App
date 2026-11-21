import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3001;

const server = http.createServer((req, res) => {
    const files = {
        "/": {
        filePath: path.join(__dirname, "public", "index.html"),
        contentType: "text/html",
        },
        "/index.html": {
        filePath: path.join(__dirname, "public", "index.html"),
        contentType: "text/html",
        },
        "/script.js": {
        filePath: path.join(__dirname, "public", "script.js"),
        contentType: "text/javascript",
        },
    };

    const requestPath = new URL(req.url, `http://localhost:${PORT}`).pathname;
    const file = files[requestPath];

    if (!file) {
        res.writeHead(404, { "Content-Type": "text/plain"});
        res.end("Not found");
        return;
    } 

    fs.readFile(file.filePath, (err, data) => {
        if (err) {
            res.writeHead(500, { "Content-Type": "text/plain" });
            res.end("Error loading index.html");
            return;
        }

        res.writeHead(200, { "Content-Type": file.contentType });
        res.end(data);
    });
});

const wss = new WebSocketServer({ server });

function broadcast(payload) {
    const message = JSON.stringify(payload);
    for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    }
}

wss.on("connection", (socket, req) => {
    const username = new URL(req.url, "http://localhost").searchParams.get("username") || "Anonymous";

    broadcast({
        type: "system",
        text: `${username} joined`,
    });

    socket.on("message", (rawData) => {
        try {
            const parsed = JSON.parse(rawData.toString());
            broadcast({
                type: "chat",
                username: parsed.username || username,
                text: parsed.text,
            });
        } catch (err) {
            console.error("Invalid incoming WebSocket message:", err);
        }
    });

    socket.on("close", () => {
        broadcast({
            type: "system",
            text: `${username} left`,
        });
    });
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
