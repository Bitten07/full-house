const app = require('./app')
const http = require('http')
const io = require("socket.io");

const PORT = process.env.PORT || 3000;

const httpServer = http.createServer(app);
const ioServer = new io.Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
})

ioServer.on("connection", (socket) => {
    console.log(`Usuário conectado: ${socket.id}`);

    socket.on("disconnect", () => {
        console.log(`Usuário desconectado: ${socket.id}`);
    });
});

httpServer.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`)
});