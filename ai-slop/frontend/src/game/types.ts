export type Vec2 = {
  x: number;
  y: number;
};

export type MapConfig = {
  name: string;
  backgroundImage: string;
  worldWidth: number;
  worldHeight: number;
  spawn: Vec2;
  player: {
    radius: number;
    speed: number;
  };
};

export type InputState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
};

export type PlayerSnapshot = {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
};

export type SnapshotMessage = {
  type: "snapshot";
  selfId: string;
  players: PlayerSnapshot[];
};

export type WelcomeMessage = {
  type: "welcome";
  playerId: string;
};

export type ServerMessage = SnapshotMessage | WelcomeMessage;
