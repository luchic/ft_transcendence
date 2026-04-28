package game

import (
	"encoding/json"
	"log"
	"math"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

type player struct {
	id      string
	x       float64
	y       float64
	input   inputState
	color   string
	conn    *websocket.Conn
	writeMu sync.Mutex
}

type Server struct {
	mu       sync.RWMutex
	cfg      mapConfig
	upgrader websocket.Upgrader
	players  map[string]*player
}

func NewServer(mapPath string) (*Server, error) {
	data, err := os.ReadFile(mapPath)
	if err != nil {
		return nil, err
	}

	var cfg mapConfig
	if err := json.Unmarshal(data, &cfg); err != nil {
		return nil, err
	}

	server := &Server{
		cfg: cfg,
		upgrader: websocket.Upgrader{
			CheckOrigin: func(r *http.Request) bool { return true },
		},
		players: make(map[string]*player),
	}

	go server.run()

	return server, nil
}

func (s *Server) HandleWebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := s.upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("upgrade websocket: %v", err)
		return
	}

	player := &player{
		id:    time.Now().UTC().Format("150405.000000000"),
		x:     s.cfg.Spawn.X,
		y:     s.cfg.Spawn.Y,
		color: "#d96c3d",
		conn:  conn,
	}

	s.mu.Lock()
	s.players[player.id] = player
	s.mu.Unlock()

	if err := s.writeJSON(player, welcomeMessage{
		Type:     "welcome",
		PlayerID: player.id,
	}); err != nil {
		_ = conn.Close()
		s.removePlayer(player.id)
		return
	}

	go s.readLoop(player)
}

func (s *Server) run() {
	ticker := time.NewTicker(50 * time.Millisecond)
	defer ticker.Stop()

	lastTick := time.Now()
	for tickTime := range ticker.C {
		delta := tickTime.Sub(lastTick).Seconds()
		lastTick = tickTime

		s.step(delta)
		s.broadcastSnapshots()
	}
}

func (s *Server) readLoop(player *player) {
	defer func() {
		_ = player.conn.Close()
		s.removePlayer(player.id)
	}()

	for {
		var message clientMessage
		if err := player.conn.ReadJSON(&message); err != nil {
			return
		}

		if message.Type != "input" {
			continue
		}

		s.mu.Lock()
		if existing, ok := s.players[player.id]; ok {
			existing.input = message.Input
		}
		s.mu.Unlock()
	}
}

func (s *Server) step(delta float64) {
	s.mu.Lock()
	defer s.mu.Unlock()

	for _, player := range s.players {
		var dx float64
		var dy float64

		if player.input.Up {
			dy--
		}
		if player.input.Down {
			dy++
		}
		if player.input.Left {
			dx--
		}
		if player.input.Right {
			dx++
		}

		length := math.Hypot(dx, dy)
		if length > 0 {
			dx /= length
			dy /= length
		}

		player.x += dx * s.cfg.Player.Speed * delta
		player.y += dy * s.cfg.Player.Speed * delta

		radius := s.cfg.Player.Radius
		player.x = clamp(player.x, radius, s.cfg.WorldWidth-radius)
		player.y = clamp(player.y, radius, s.cfg.WorldHeight-radius)
	}
}

func (s *Server) broadcastSnapshots() {
	s.mu.RLock()
	snapshots := make([]playerSnapshot, 0, len(s.players))
	players := make([]*player, 0, len(s.players))
	for _, current := range s.players {
		players = append(players, current)
		snapshots = append(snapshots, playerSnapshot{
			ID:     current.id,
			X:      current.x,
			Y:      current.y,
			Radius: s.cfg.Player.Radius,
			Color:  current.color,
		})
	}
	s.mu.RUnlock()

	for _, current := range players {
		if err := s.writeJSON(current, snapshotMessage{
			Type:    "snapshot",
			SelfID:  current.id,
			Players: snapshots,
		}); err != nil {
			_ = current.conn.Close()
			s.removePlayer(current.id)
		}
	}
}

func (s *Server) removePlayer(id string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.players, id)
}

func (s *Server) writeJSON(player *player, payload any) error {
	player.writeMu.Lock()
	defer player.writeMu.Unlock()
	return player.conn.WriteJSON(payload)
}

func clamp(value float64, min float64, max float64) float64 {
	if value < min {
		return min
	}
	if value > max {
		return max
	}
	return value
}
