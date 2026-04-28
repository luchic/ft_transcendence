package game

type vec2 struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

type mapConfig struct {
	Name            string  `json:"name"`
	BackgroundImage string  `json:"backgroundImage"`
	WorldWidth      float64 `json:"worldWidth"`
	WorldHeight     float64 `json:"worldHeight"`
	Spawn           vec2    `json:"spawn"`
	Player          struct {
		Radius float64 `json:"radius"`
		Speed  float64 `json:"speed"`
	} `json:"player"`
}

type inputState struct {
	Up    bool `json:"up"`
	Down  bool `json:"down"`
	Left  bool `json:"left"`
	Right bool `json:"right"`
}

type clientMessage struct {
	Type  string     `json:"type"`
	Input inputState `json:"input"`
}

type playerSnapshot struct {
	ID     string  `json:"id"`
	X      float64 `json:"x"`
	Y      float64 `json:"y"`
	Radius float64 `json:"radius"`
	Color  string  `json:"color"`
}

type snapshotMessage struct {
	Type    string           `json:"type"`
	SelfID  string           `json:"selfId"`
	Players []playerSnapshot `json:"players"`
}

type welcomeMessage struct {
	Type     string `json:"type"`
	PlayerID string `json:"playerId"`
}
