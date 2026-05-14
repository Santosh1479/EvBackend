const dotenv = require('dotenv');
dotenv.config();
const http = require("http");
const app = require("./app.js");
const socketio = require('socket.io');
const express = require("express");
const path = require("path");

const port = process.env.PORT || 3000;

const server = http.createServer(app);
const io = socketio(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true,
    allowEIO3: true
  },
  transports: ['polling', 'websocket'],
  pingInterval: 25000,
  pingTimeout: 5000,
  maxHttpBufferSize: 1e6
});

app.set("view engine", "ejs");

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("sendLocation", (data) => {
    console.log("Location received:", data);
    io.emit("receiveLocation", { id: socket.id, ...data });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

app.use(express.static(path.join(__dirname, 'public')));

server.listen(port, '0.0.0.0', () => {
  console.log(`Example app listening on port ${port} on all interfaces (0.0.0.0)`)
  console.log(`Accessible from: http://localhost:${port}, http://192.168.0.46:${port}, http://10.172.236.11:${port}`)
});