import type { InputState, ServerMessage } from "../types";

type MessageHandler = (message: ServerMessage) => void;

export class GameSocket {
  private socket: WebSocket | null = null;

  constructor(private readonly onMessage: MessageHandler) {}

  connect() {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const host = window.location.hostname || "localhost";
    const port = "8080";

    this.socket = new WebSocket(`${protocol}://${host}:${port}/ws`);

    this.socket.addEventListener("message", (event) => {
      const parsed = JSON.parse(event.data) as ServerMessage;
      this.onMessage(parsed);
    });
  }

  sendInput(input: InputState) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return;
    }

    this.socket.send(
      JSON.stringify({
        type: "input",
        input
      })
    );
  }

  disconnect() {
    this.socket?.close();
    this.socket = null;
  }
}
