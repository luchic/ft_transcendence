# Tiny Top-Down Game

Small full-stack game prototype built under `ai-slop`.

## Stack

- Frontend: React + Vite + Phaser
- Backend: Go + WebSocket
- Data: JSON map config in `shared/map.json`
- Game logic: server authoritative movement

## Run

Backend:

```bash
cd ai-slop/backend
go run .
```

Frontend:

```bash
cd ai-slop/frontend
npm install
npm run dev
```

The frontend expects the backend on `ws://localhost:8080/ws`.

## What is implemented

- One player connects to the server
- Player movement is sent as input over WebSocket
- Server updates the player position on a fixed tick
- Client renders the server state on a top-down map
- Camera follows the local player

