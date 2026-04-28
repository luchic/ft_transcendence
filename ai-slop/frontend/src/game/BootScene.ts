import Phaser from "phaser";
import mapConfig from "../../../shared/map.json";
import type { MapConfig } from "./types";

export class BootScene extends Phaser.Scene {
  static key = "boot";

  private readonly config = mapConfig as MapConfig;

  constructor() {
    super(BootScene.key);
  }

  preload() {
    this.load.image("world", this.config.backgroundImage);
  }

  create() {
    this.scene.start("game", {
      mapConfig: this.config
    });
  }
}
