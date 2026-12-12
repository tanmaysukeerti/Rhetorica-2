import Phaser from 'phaser';
import type {
  ClutchBridge,
  ClutchGraphicsMode,
  ClutchPresentationCommand,
} from '../contracts';

interface CreateClutchGameOptions {
  parent: HTMLElement;
  bridge: ClutchBridge;
  quality: ClutchGraphicsMode;
  reducedMotion: boolean;
}

export interface ClutchGameHandle {
  destroy: () => void;
}

const ARENA_WIDTH = 1280;
const ARENA_HEIGHT = 720;

const COLORS = {
  ink: 0x160f29,
  surface: 0x24163d,
  purple: 0xa855f7,
  purpleDeep: 0x7e22ce,
  orange: 0xf97316,
  orangeDeep: 0xc2410c,
  cyan: 0x22d3ee,
  green: 0x22c55e,
  rose: 0xf43f5e,
  paper: 0xf8fafc,
};

function rendererName(game: Phaser.Game): 'webgl' | 'canvas' {
  return game.renderer.type === Phaser.WEBGL ? 'webgl' : 'canvas';
}

export async function createClutchGame({
  parent,
  bridge,
  quality: initialQuality,
  reducedMotion: initialReducedMotion,
}: CreateClutchGameOptions): Promise<ClutchGameHandle> {
  let quality = initialQuality;
  let reducedMotion = initialReducedMotion;
  let disposed = false;
  let removeCommandListener = () => {};

  class ClutchArenaScene extends Phaser.Scene {
    private flowNodes: Phaser.GameObjects.Container[] = [];
    private flowLines!: Phaser.GameObjects.Graphics;
    private responseFlash!: Phaser.GameObjects.Graphics;
    private argusCase!: Phaser.GameObjects.Image;
    private felix!: Phaser.GameObjects.Image;
    private motes: Phaser.GameObjects.Arc[] = [];
    private sampleElapsed = 0;
    private sampleFrames = 0;

    constructor() {
      super('ClutchArena');
    }

    preload() {
      this.load.image('clutch-arena', '/clutch/v1/boss-arena-production.png');
    }

    create() {
      this.drawArena();
      this.drawBossCollision();
      this.rebuildMotes();

      removeCommandListener = bridge.onCommand((command) => this.handleCommand(command));
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, removeCommandListener);
      bridge.emit({ type: 'READY', renderer: rendererName(this.game) });
    }

    update(_time: number, delta: number) {
      this.sampleElapsed += delta;
      this.sampleFrames += 1;

      if (this.sampleElapsed >= 2_000) {
        const fps = Math.round((this.sampleFrames * 1_000) / this.sampleElapsed);
        bridge.emit({ type: 'PERFORMANCE_SAMPLE', fps });
        this.sampleElapsed = 0;
        this.sampleFrames = 0;
      }
    }

    private drawArena() {
      const arena = this.add.image(640, 360, 'clutch-arena').setDisplaySize(ARENA_WIDTH, ARENA_HEIGHT);
      const atmosphere = this.add.graphics();
      atmosphere.fillGradientStyle(0x08050f, 0x08050f, COLORS.ink, COLORS.ink, 0.12, 0.12, 0.26, 0.26);
      atmosphere.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      const broadcastFrame = this.add.graphics();
      broadcastFrame.lineStyle(1, 0xffffff, 0.14);
      broadcastFrame.strokeRect(10, 10, 1260, 700);

      if (!reducedMotion && quality !== 'saver') {
        arena.setScale(1.015);
        this.tweens.add({
          targets: arena,
          scale: 1.035,
          duration: 8_000,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
    }

    private drawBossCollision() {
      this.flowLines = this.add.graphics();
      this.responseFlash = this.add.graphics();

      const pulse = this.add.circle(640, 456, 18, COLORS.paper, 0.16)
        .setStrokeStyle(3, COLORS.cyan, 0.38);
      pulse.setBlendMode(Phaser.BlendModes.ADD);

      if (!reducedMotion) {
        this.tweens.add({
          targets: pulse,
          scale: 1.7,
          alpha: 0.03,
          duration: 1_050,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
    }

    private drawLivingFlow() {
      this.flowLines = this.add.graphics();
      this.responseFlash = this.add.graphics();

      const labels = ['CLAIM', 'WARRANT', 'EVIDENCE', 'IMPACT'];
      const codes = ['C-01', 'W-02', 'E-03', 'I-04'];
      const xPositions = [388, 556, 724, 892];
      const flowY = 280;

      const flowPlate = this.add.rectangle(640, flowY, 690, 128, 0x070510, 0.58)
        .setStrokeStyle(2, COLORS.cyan, 0.18);
      flowPlate.setBlendMode(Phaser.BlendModes.SCREEN);

      this.flowLines.lineStyle(22, COLORS.cyan, 0.08);
      this.flowLines.lineBetween(xPositions[0], flowY, xPositions[3], flowY);
      this.flowLines.lineStyle(8, COLORS.purple, 0.2);
      this.flowLines.lineBetween(xPositions[0], flowY, xPositions[3], flowY);
      this.flowLines.lineStyle(3, COLORS.cyan, 0.96);
      this.flowLines.lineBetween(xPositions[0], flowY, xPositions[3], flowY);

      labels.forEach((label, index) => {
        const isTarget = index === 1;
        const accent = isTarget ? COLORS.orange : index > 1 ? COLORS.cyan : COLORS.purple;
        const container = this.add.container(xPositions[index], flowY);
        const outerGlow = this.add.rectangle(0, 0, 145, 90, accent, 0.09)
          .setStrokeStyle(10, accent, 0.07);
        outerGlow.setBlendMode(Phaser.BlendModes.ADD);
        const glass = this.add.rectangle(0, 0, 132, 76, 0x0f172a, 0.94)
          .setStrokeStyle(isTarget ? 4 : 2, accent, 1);
        const topRule = this.add.rectangle(0, -34, 104, 3, accent, 1);
        const code = this.add.text(-52, -24, codes[index], {
          fontFamily: 'JetBrains Mono',
          fontSize: '8px',
          color: isTarget ? '#FDBA74' : '#A5F3FC',
          letterSpacing: 1,
        }).setOrigin(0, 0.5);
        const text = this.add.text(0, 8, label, {
          fontFamily: 'JetBrains Mono',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#F8FAFC',
          letterSpacing: 2,
        }).setOrigin(0.5);

        container.add([outerGlow, glass, topRule, code, text]);
        this.flowNodes.push(container);
      });

      const hintBackdrop = this.add.rectangle(640, 364, 455, 38, 0x070510, 0.74)
        .setStrokeStyle(1, COLORS.purple, 0.24);
      const hint = this.add.text(640, 364, 'TARGET ACQUIRED  •  BREAK THE WARRANT', {
        fontFamily: 'JetBrains Mono',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#DDD6FE',
        letterSpacing: 2,
      }).setOrigin(0.5);
      hintBackdrop.setBlendMode(Phaser.BlendModes.SCREEN);

      const pulse = this.add.circle(xPositions[0], flowY, 7, COLORS.paper, 1)
        .setStrokeStyle(8, COLORS.cyan, 0.22);
      pulse.setBlendMode(Phaser.BlendModes.ADD);

      this.add.text(640, 122, 'ARGUMENT MAP // LIVE', {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#E2E8F0',
        letterSpacing: 3,
      }).setOrigin(0.5).setAlpha(0.72);

      if (!reducedMotion) {
        this.flowNodes.forEach((node) => node.setScale(0.72).setAlpha(0));
        this.tweens.add({
          targets: this.flowNodes,
          scale: 1,
          alpha: 1,
          duration: 520,
          delay: this.tweens.stagger(95),
          ease: 'Back.Out',
        });
        this.tweens.add({
          targets: pulse,
          x: xPositions[3],
          alpha: 0.2,
          duration: 1_900,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
    }

    private drawCharacters() {
      const playerGlow = this.add.ellipse(205, 490, 330, 390, COLORS.purple, 0.14)
        .setStrokeStyle(3, COLORS.purple, 0.28);
      playerGlow.setBlendMode(Phaser.BlendModes.ADD);
      const opponentGlow = this.add.ellipse(1070, 468, 340, 420, COLORS.orange, 0.12)
        .setStrokeStyle(3, COLORS.orange, 0.24);
      opponentGlow.setBlendMode(Phaser.BlendModes.ADD);

      this.add.ellipse(205, 604, 236, 42, 0x000000, 0.58);
      this.add.ellipse(1070, 638, 260, 44, 0x000000, 0.6);

      this.felix = this.add.image(205, 462, 'clutch-felix').setDisplaySize(310, 310);
      this.felix.setOrigin(0.5, 0.5);
      this.argusCase = this.add.image(1070, 448, 'clutch-argus').setDisplaySize(286, 429);
      this.argusCase.setOrigin(0.5, 0.5);

      this.drawNameplate(208, 622, 'FELIX', 'CHALLENGER', COLORS.purple, false);
      this.drawNameplate(1072, 622, 'PROF. ARGUS', 'GRAND ADJUDICATOR', COLORS.orange, true);

      if (!reducedMotion) {
        this.felix.x = -90;
        this.argusCase.x = 1370;
        this.tweens.add({ targets: this.felix, x: 205, duration: 680, delay: 100, ease: 'Back.Out' });
        this.tweens.add({ targets: this.argusCase, x: 1070, duration: 760, delay: 150, ease: 'Back.Out' });
        this.tweens.add({ targets: [playerGlow, opponentGlow], scale: 1.07, alpha: 0.22, duration: 2_200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this.tweens.add({ targets: this.argusCase, y: 442, angle: 0.8, duration: 1_900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }

    private drawNameplate(x: number, y: number, name: string, role: string, accent: number, alignRight: boolean) {
      const plate = this.add.container(x, y);
      const glow = this.add.rectangle(0, 0, 236, 66, accent, 0.09).setStrokeStyle(8, accent, 0.07);
      const body = this.add.rectangle(0, 0, 220, 54, 0x070510, 0.9).setStrokeStyle(2, accent, 0.86);
      const edge = this.add.rectangle(alignRight ? 103 : -103, 0, 6, 38, accent, 1);
      const origin = alignRight ? 1 : 0;
      const textX = alignRight ? 88 : -88;
      const title = this.add.text(textX, -9, name, {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#F8FAFC',
        letterSpacing: 2,
      }).setOrigin(origin, 0.5);
      const subtitle = this.add.text(textX, 13, role, {
        fontFamily: 'JetBrains Mono',
        fontSize: '8px',
        color: alignRight ? '#FED7AA' : '#D8B4FE',
        letterSpacing: 2,
      }).setOrigin(origin, 0.5);
      plate.add([glow, body, edge, title, subtitle]);
    }

    private rebuildMotes() {
      this.motes.forEach((mote) => mote.destroy());
      this.motes = [];

      if (quality === 'saver' || reducedMotion) return;
      const count = quality === 'high' ? 48 : 18;

      for (let index = 0; index < count; index += 1) {
        const x = 90 + ((index * 83) % 1_100);
        const y = 115 + ((index * 47) % 500);
        const color = index % 3 === 0 ? COLORS.orange : index % 2 === 0 ? COLORS.cyan : COLORS.purple;
        const mote = this.add.circle(x, y, 2 + (index % 3), color, 0.35);
        this.motes.push(mote);
        this.tweens.add({
          targets: mote,
          y: y - 35 - (index % 5) * 5,
          alpha: 0.08,
          duration: 1_700 + (index % 6) * 190,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
    }

    private handleCommand(command: ClutchPresentationCommand) {
      if (command.type === 'SET_QUALITY') {
        quality = command.mode;
        this.rebuildMotes();
        return;
      }

      if (command.type === 'SET_REDUCED_MOTION') {
        reducedMotion = command.enabled;
        if (reducedMotion) this.tweens.killAll();
        this.rebuildMotes();
        return;
      }

      if (command.type === 'RESET_EXCHANGE') {
        this.scene.restart();
        return;
      }

      this.playResolution(command.correct);
    }

    private playResolution(correct: boolean) {
      this.responseFlash.clear();
      const collisionX = 640;
      const collisionY = 456;

      if (correct) {
        this.responseFlash.lineStyle(42, COLORS.cyan, 0.08);
        this.responseFlash.lineBetween(350, 475, collisionX, collisionY);
        this.responseFlash.lineStyle(12, COLORS.purple, 0.48);
        this.responseFlash.lineBetween(350, 475, collisionX, collisionY);
        this.responseFlash.lineStyle(4, COLORS.paper, 1);
        this.responseFlash.lineBetween(350, 475, collisionX, collisionY);

        if (reducedMotion) {
          return;
        }

        this.spawnFlowShards(collisionX, collisionY, COLORS.cyan);
        this.spawnFlowShards(collisionX + 18, collisionY, COLORS.purple);
        this.cameras.main.shake(170, 0.006);
        this.cameras.main.flash(95, 192, 250, 255, false);
        this.cameras.main.zoomTo(1.035, 130, 'Quad.Out', false, (_camera, progress) => {
          if (progress === 1) this.cameras.main.zoomTo(1, 220, 'Quad.InOut');
        });
      } else {
        this.responseFlash.lineStyle(40, COLORS.orange, 0.1);
        this.responseFlash.lineBetween(930, 470, collisionX, collisionY);
        this.responseFlash.lineStyle(11, COLORS.rose, 0.5);
        this.responseFlash.lineBetween(930, 470, collisionX, collisionY);
        this.responseFlash.lineStyle(4, COLORS.orange, 1);
        this.responseFlash.lineBetween(930, 470, collisionX, collisionY);

        if (reducedMotion) {
          return;
        }

        this.spawnFlowShards(collisionX, collisionY, COLORS.orange);
        this.spawnFlowShards(collisionX - 18, collisionY, COLORS.rose);
        this.cameras.main.shake(150, 0.0048);
        this.cameras.main.flash(80, 255, 128, 64, false);
      }
    }

    private spawnFlowShards(x: number, y: number, color: number) {
      const shardCount = quality === 'high' ? 22 : quality === 'normal' ? 12 : 5;

      for (let index = 0; index < shardCount; index += 1) {
        const angle = (Math.PI * 2 * index) / shardCount;
        const distance = 55 + (index % 4) * 14;
        const shard = this.add.rectangle(x, y, 8 + (index % 3) * 3, 3, color, 0.95)
          .setRotation(angle);
        shard.setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: shard,
          x: x + Math.cos(angle) * distance,
          y: y + Math.sin(angle) * distance,
          angle: shard.angle + 140,
          alpha: 0,
          scale: 0.3,
          duration: 360 + (index % 5) * 35,
          ease: 'Quad.Out',
          onComplete: () => shard.destroy(),
        });
      }
    }
  }

  try {
    if (new URLSearchParams(window.location.search).get('clutchFallback') === '1') {
      throw new Error('Renderer fallback forced for verification.');
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      backgroundColor: '#160F29',
      banner: false,
      autoFocus: false,
      transparent: false,
      render: {
        antialias: true,
        powerPreference: quality === 'high' ? 'high-performance' : 'default',
        failIfMajorPerformanceCaveat: false,
      },
      fps: {
        target: quality === 'saver' ? 30 : 60,
        limit: quality === 'saver' ? 30 : 0,
      },
      scale: {
        parent,
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: ARENA_WIDTH,
        height: ARENA_HEIGHT,
        autoRound: true,
      },
      scene: ClutchArenaScene,
      callbacks: {
        postBoot: (bootedGame) => {
          bootedGame.canvas.setAttribute('aria-hidden', 'true');
          bootedGame.canvas.setAttribute('role', 'presentation');
          bootedGame.canvas.tabIndex = -1;
        },
      },
    });

    return {
      destroy() {
        if (disposed) return;
        disposed = true;
        removeCommandListener();
        game.destroy(true);
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The arena renderer could not start.';
    bridge.emit({ type: 'FATAL_ERROR', message });
    throw error;
  }
}
