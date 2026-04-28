package main

import (
	"log"
	"net/http"

	"ai-slop-topdown-backend/internal/game"
)

func main() {
	server, err := game.NewServer("../shared/map.json")
	if err != nil {
		log.Fatalf("load server: %v", err)
	}

	http.HandleFunc("/ws", server.HandleWebSocket)

	log.Println("game server listening on :8080")
	if err := http.ListenAndServe(":8080", nil); err != nil {
		log.Fatalf("listen: %v", err)
	}
}
