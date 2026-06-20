import Phaser from 'phaser';

export class MainScene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private companion!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private interactKey!: Phaser.Input.Keyboard.Key;
  
  private onZoneEnter?: (zoneId: string) => void;
  private interactText!: Phaser.GameObjects.Text;
  
  private obstaclesGroup!: Phaser.Physics.Arcade.StaticGroup;
  
  private activeZone: string | null = null;
  private dayNightOverlay!: Phaser.GameObjects.Rectangle;
  public isPaused: boolean = false;

  constructor() {
    super('MainScene');
  }

  preload() {
    this.load.image('city_center_map', '/city_center_map.png');
    this.load.image('character', '/character.png');
    this.load.image('companion', '/companion.png');
  }

  create() {
    // Background Map
    const bg = this.add.image(0, 0, 'city_center_map').setOrigin(0, 0);
    const worldSizeX = bg.width;
    const worldSizeY = bg.height;
    
    this.physics.world.setBounds(0, 0, worldSizeX, worldSizeY);

    this.obstaclesGroup = this.physics.add.staticGroup();

    // Helper to add an invisible building collider, an interaction zone, and a label
    const addBuildingZone = (x: number, y: number, w: number, h: number, zoneId: string, label: string) => {
      // Create invisible obstacle block
      const block = this.add.rectangle(x, y, w, h, 0x000000, 0);
      this.physics.add.existing(block, true); // Ensure static body
      this.obstaclesGroup.add(block);

      // Create an interaction zone slightly larger than the block
      const padding = 120; // Increased padding significantly so it's impossible to miss
      const zRect = new Phaser.Geom.Rectangle(
        x - w/2 - padding,
        y - h/2 - padding,
        w + padding*2,
        h + padding*2
      );
      
      // Add a floating label to make it obvious
      this.add.text(x, y + h/2 + 20, label, {
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#000000cc',
        padding: { x: 10, y: 5 },
        fontFamily: 'Inter, sans-serif',
        fontStyle: 'bold'
      }).setOrigin(0.5);
      
      return { id: zoneId, rect: zRect };
    };

    // We assume a standard intersection layout for the generated image
    const interactZones: { id: string; rect: Phaser.Geom.Rectangle }[] = [];
    
    // Office (CORP. HQ) is on the mid-left
    interactZones.push(addBuildingZone(worldSizeX * 0.1, worldSizeY * 0.3, 150, 300, 'office', '🏢 WORK (Office)'));
    
    // Bank is on the top-left (center-ish)
    interactZones.push(addBuildingZone(worldSizeX * 0.3, worldSizeY * 0.15, 200, 200, 'bank', '🏦 BANK'));
    
    // Hospital is on the top-right
    interactZones.push(addBuildingZone(worldSizeX * 0.75, worldSizeY * 0.2, 350, 250, 'hospital', '🏥 HOSPITAL'));
    
    // Apartments are on the bottom-left
    interactZones.push(addBuildingZone(worldSizeX * 0.25, worldSizeY * 0.75, 300, 350, 'apartment', '🏠 HOME'));
    
    // Mall is on the bottom-right
    interactZones.push(addBuildingZone(worldSizeX * 0.75, worldSizeY * 0.75, 400, 350, 'mall', '🛍️ MALL'));

    // Player
    // Start player near the bottom center so they aren't stuck inside a building collider
    this.player = this.physics.add.sprite(worldSizeX * 0.5, worldSizeY * 0.9, 'character');
    this.player.setScale(0.12);
    this.player.setCollideWorldBounds(true);
    
    // Set a smaller collision box for the player to slip through alleys easily
    this.player.body.setSize(this.player.width * 0.5, this.player.height * 0.5);

    // Collisions
    this.physics.add.collider(this.player, this.obstaclesGroup);

    // Companion
    this.companion = this.add.sprite(this.player.x - 40, this.player.y - 40, 'companion') as any;
    this.companion.setScale(0.08);
    this.companion.setDepth(50);
    this.player.setDepth(50);

    // Camera
    this.cameras.main.startFollow(this.player);
    this.cameras.main.setBounds(0, 0, worldSizeX, worldSizeY);
    this.cameras.main.setZoom(1.2);

    // Controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    // Interaction Prompt Text
    this.interactText = this.add.text(0, 0, 'Press SPACE to Interact', {
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#00000088',
      padding: { x: 8, y: 4 },
      fontFamily: 'Inter, sans-serif',
      fontStyle: 'bold'
    });
    this.interactText.setOrigin(0.5, 1);
    this.interactText.setVisible(false);
    this.interactText.setDepth(200);

    // Save zones for update loop
    (this as any).interactZones = interactZones;

    // Day/Night overlay
    this.dayNightOverlay = this.add.rectangle(0, 0, worldSizeX, worldSizeY, 0x000033, 0);
    this.dayNightOverlay.setOrigin(0, 0);
    this.dayNightOverlay.setDepth(100);
  }

  update(time: number, _delta: number) {
    if (this.isPaused) {
      this.player.setVelocity(0);
      return;
    }

    const speed = 400;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    
    body.setVelocity(0);

    if (this.cursors.left.isDown) body.setVelocityX(-speed);
    else if (this.cursors.right.isDown) body.setVelocityX(speed);

    if (this.cursors.up.isDown) body.setVelocityY(-speed);
    else if (this.cursors.down.isDown) body.setVelocityY(speed);

    // Companion follow logic
    const targetX = this.player.x - 50;
    const targetY = this.player.y - 50;
    
    // Smooth interpolation
    this.companion.x += (targetX - this.companion.x) * 0.1;
    
    // Floating effect using Math.sin
    const floatOffset = Math.sin(time / 200) * 10; 
    this.companion.y += (targetY - this.companion.y) * 0.1;
    // Apply floating visually but maintain base Y logically
    (this.companion as any).baseY = (this.companion as any).baseY || this.companion.y;
    (this.companion as any).baseY += (targetY - (this.companion as any).baseY) * 0.1;
    this.companion.y = (this.companion as any).baseY + floatOffset;
    
    // Check zones
    let inZone: string | null = null;
    const zones = (this as any).interactZones as { id: string; rect: Phaser.Geom.Rectangle }[];
    
    for (const z of zones) {
      if (z.rect.contains(this.player.x, this.player.y)) {
        inZone = z.id;
        break;
      }
    }

    this.activeZone = inZone;

    if (this.activeZone) {
      this.interactText.setVisible(true);
      this.interactText.setPosition(this.player.x, this.player.y - 60);
      
      // Check for Spacebar JustDown
      if (Phaser.Input.Keyboard.JustDown(this.interactKey) && this.onZoneEnter) {
        this.onZoneEnter(this.activeZone);
      }
    } else {
      this.interactText.setVisible(false);
    }
  }

  public setZoneCallback(callback: (zoneId: string) => void) {
    this.onZoneEnter = callback;
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused) {
      this.player.setVelocity(0);
      // Reset keys so they don't get stuck
      if (this.cursors) {
        this.cursors.left.reset();
        this.cursors.right.reset();
        this.cursors.up.reset();
        this.cursors.down.reset();
        this.interactKey.reset();
      }
    }
  }

  public updateTimeOfDay(hour: number) {
    let alpha = 0;
    if (hour < 6) alpha = 0.6; 
    else if (hour < 8) alpha = 0.3; 
    else if (hour < 18) alpha = 0; 
    else if (hour < 20) alpha = 0.3; 
    else alpha = 0.6; 

    this.tweens.add({
      targets: this.dayNightOverlay,
      fillAlpha: alpha,
      duration: 1000
    });
  }
}
