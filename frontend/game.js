const config = {
    type: Phaser.AUTO,
    parent: 'gameContainer',
    width: window.innerWidth,
    height: window.innerHeight,
    physics: {
        default: 'arcade',
        arcade: {
            debug: false,
            gravity: { y: 0 }
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);
const socket = io('http://localhost:3001');

let player;
let otherPlayers = {};
let cursors;

function preload() {
}

function create() {
    // Create player sprite (placeholder)
    player = this.add.rectangle(400, 300, 32, 32, 0x00ff00);
    this.physics.add.existing(player);
    player.body.setCollideWorldBounds(true);

    // Create keyboard input ONCE
    cursors = this.input.keyboard.createCursorKeys();

    // Handle existing players when joining
    socket.on('existingPlayers', (players) => {
        for (let playerId in players) {
            if (playerId !== socket.id) {
                if (!otherPlayers[playerId]) {
                    otherPlayers[playerId] = this.add.rectangle(players[playerId].x, players[playerId].y, 32, 32, 0xff0000);
                    this.physics.add.existing(otherPlayers[playerId]);
                }
            }
        }
    });

    // Handle new players joining
    socket.on('playerJoined', (data) => {
        if (!otherPlayers[data.playerId]) {
            otherPlayers[data.playerId] = this.add.rectangle(data.x, data.y, 32, 32, 0xff0000);
            this.physics.add.existing(otherPlayers[data.playerId]);
        }
    });

    // Handle players leaving
    socket.on('playerLeft', (data) => {
        if (otherPlayers[data.playerId]) {
            otherPlayers[data.playerId].destroy();
            delete otherPlayers[data.playerId];
        }
    });
    // Socket events
    socket.on('connect', () => {
        console.log('Connected to server:', socket.id);
    });

    socket.on('playerMoved', (data) => {
        if (data.playerId !== socket.id) {
            if (!otherPlayers[data.playerId]) {
                otherPlayers[data.playerId] = this.add.rectangle(data.x, data.y, 32, 32, 0xff0000);
                this.physics.add.existing(otherPlayers[data.playerId]);
            } else {
                otherPlayers[data.playerId].x = data.x;
                otherPlayers[data.playerId].y = data.y;
            }
        }
    });
}

function update() {
    const speed = 3;
    let moved = false;

    if (cursors.up.isDown) {
        player.y -= speed;
        moved = true;
    }
    if (cursors.left.isDown) {
        player.x -= speed;
        moved = true;
    }
    if (cursors.down.isDown) {
        player.y += speed;
        moved = true;
    }
    if (cursors.right.isDown) {
        player.x += speed;
        moved = true;
    }

    if (moved) {
        socket.emit('playerMove', { x: player.x, y: player.y });
    }
}