const app = require('./app')
const http = require('http')
const io = require("socket.io");
const RegisterMesaEvent = require('./socket/mesa.socket');

const PORT = process.env.PORT || 3000;

const httpServer = http.createServer(app);
const ioServer = new io.Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    },
    // A imagem do mapa e os documentos (imagens/PDFs) passam do limite padrão de 1 MB.
    maxHttpBufferSize: 25e6
})

RegisterMesaEvent(ioServer);

httpServer.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`)
});