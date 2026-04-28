import Phaser from "phaser";
import { GameSocket } from "./net/GameSocket";
import type {
  InputState,
  MapConfig,
  PlayerSnapshot,
  ServerMessage
} from "./types";

type SceneData = {
  mapConfig: MapConfig;
};

export class GameScene extends Phaser.Scene {
  static key = "game";

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<"up" | "left" | "down" | "right", Phaser.Input.Keyboard.Key>;
  private socket!: GameSocket;
  private mapConfig!: MapConfig;
  private selfId: string | null = null;
  private inputState: InputState = {
    up: false,
    down: false,
    left: false,
    right: false
  };
  private players = new Map<string, Phaser.GameObjects.Container>();
  private latestSnapshots = new Map<string, PlayerSnapshot>();

  constructor() {
    super(GameScene.key);
  }

  init(data: SceneData) {
    this.mapConfig = data.mapConfig;
  }

  create() {
    this.add.image(0, 0, "world").setOrigin(0, 0);
    this.physics.world.setBounds(
      0,
      0,
      this.mapConfig.worldWidth,
      this.mapConfig.worldHeight
    );
    this.cameras.main.setBounds(
      0,
      0,
      this.mapConfig.worldWidth,
      this.mapConfig.worldHeight
    );

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      right: Phaser.Input.Keyboard.KeyCodes.D
    }) as Record<
      "up" | "left" | "down" | "right",
      Phaser.Input.Keyboard.Key
    >;

    this.socket = new GameSocket((message) => this.handleServerMessage(message));
    this.socket.connect();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.socket.disconnect();
    });

    this.time.addEvent({
      delay: 50,
      loop: true,
      callback: () => {
        const nextInput = this.readInputState();
        if (this.hasInputChanged(nextInput)) {
          this.inputState = nextInput;
        }
        this.socket.sendInput(this.inputState);
      }
    });

    this.add
      .text(18, 18, "Move: WASD or Arrow Keys", {
        color: "#fff8dc",
        fontFamily: "Trebuchet MS",
        fontSize: "18px",
        stroke: "#23301c",
        strokeThickness: 4
      })
      .setScrollFactor(0)
      .setDepth(10);
  }

  update() {
    for (const [id, sprite] of this.players.entries()) {
      const snapshot = this.latestSnapshots.get(id);
      if (!snapshot) {
        continue;
      }

      sprite.setPosition(snapshot.x, snapshot.y);
    }

    if (this.selfId) {
      const selfSprite = this.players.get(this.selfId);
      if (selfSprite) {
        this.cameras.main.centerOn(selfSprite.x, selfSprite.y);
      }
    }
  }

  private handleServerMessage(message: ServerMessage) {
    if (message.type === "welcome") {
      this.selfId = message.playerId;
      return;
    }

    if (message.type !== "snapshot") {
      return;
    }

    this.selfId = message.selfId;
    const activeIds = new Set(message.players.map((player) => player.id));

    for (const player of message.players) {
      this.latestSnapshots.set(player.id, player);
      if (!this.players.has(player.id)) {
        this.players.set(player.id, this.createPlayer(player));
      }
    }

    for (const [id, sprite] of this.players.entries()) {
      if (activeIds.has(id)) {
        continue;
      }

      sprite.destroy();
      this.players.delete(id);
      this.latestSnapshots.delete(id);
    }
  }

  private createPlayer(player: PlayerSnapshot) {
    const shadow = this.add
      .ellipse(0, 12, player.radius * 1.6, player.radius, 0x000000, 0.22)
      .setDepth(0);
    const body = this.add
      .circle(0, 0, player.radius, Phaser.Display.Color.HexStringToColor(player.color).color)
      .setStrokeStyle(3, 0xf7f1dd, 0.95)
      .setDepth(1);
    const marker = this.add.rectangle(0, -player.radius - 8, 12, 12, 0xf7f1dd).setRotation(
      Math.PI / 4
    );

    const container = this.add.container(player.x, player.y, [shadow, body, marker]);
    if (player.id === this.selfId) {
      container.setDepth(5);
    }
    return container;
  }

  private readInputState(): InputState {
    return {
      up: this.cursors.up.isDown || this.wasd.up.isDown,
      down: this.cursors.down.isDown || this.wasd.down.isDown,
      left: this.cursors.left.isDown || this.wasd.left.isDown,
      right: this.cursors.right.isDown || this.wasd.right.isDown
    };
  }

  private hasInputChanged(nextInput: InputState) {
    return (
      this.inputState.up !== nextInput.up ||
      this.inputState.down !== nextInput.down ||
      this.inputState.left !== nextInput.left ||
      this.inputState.right !== nextInput.right
    );
  }
}
