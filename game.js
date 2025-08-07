// --- INPUT HANDLER ---
// Handles user input for controlling the car.
class InputHandler {
    constructor() {
        this.keys = [];
        window.addEventListener('keydown', e => {
            if ((e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') && this.keys.indexOf(e.key) === -1) {
                this.keys.push(e.key);
            }
        });
        window.addEventListener('keyup', e => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                this.keys.splice(this.keys.indexOf(e.key), 1);
            }
        });
    }
}

// --- CAR CLASS ---
// Represents a car with physics and drawing capabilities.
class Car {
    constructor(x, y, width, height, color = 'blue') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;

        // Physics properties
        this.speed = 0;
        this.acceleration = 0.2;
        this.maxSpeed = 5;
        this.friction = 0.05;
        this.angle = 0;
        this.turnSpeed = 0.03;

        // Racing properties
        this.laps = 0;
        this.lapTimes = [];
        this.canCompleteLap = false; // True once the car passes the halfway point of the track
    }

    update(input) {
        // --- Movement ---
        if (input.keys.includes('ArrowUp')) {
            this.speed += this.acceleration;
        }
        if (input.keys.includes('ArrowDown')) {
            this.speed -= this.acceleration;
        }

        // Cap speed
        if (this.speed > this.maxSpeed) this.speed = this.maxSpeed;
        if (this.speed < -this.maxSpeed / 2) this.speed = -this.maxSpeed / 2;

        // Friction
        if (this.speed > 0) this.speed -= this.friction;
        if (this.speed < 0) this.speed += this.friction;
        if (Math.abs(this.speed) < this.friction) this.speed = 0;

        // --- Turning ---
        if (this.speed !== 0) {
            const flip = this.speed > 0 ? 1 : -1;
            if (input.keys.includes('ArrowLeft')) {
                this.angle -= this.turnSpeed * flip;
            }
            if (input.keys.includes('ArrowRight')) {
                this.angle += this.turnSpeed * flip;
            }
        }

        // Update position based on speed and angle
        this.x -= Math.sin(this.angle) * this.speed;
        this.y -= Math.cos(this.angle) * this.speed;
    }

    draw(context) {
        context.save();
        context.translate(this.x, this.y);
        context.rotate(this.angle);
        context.fillStyle = this.color;
        context.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        context.restore();
    }
}

// --- BOT CAR CLASS ---
// An extension of the Car class controlled by AI instead of player input.
class BotCar extends Car {
    constructor(x, y, width, height, color, waypoints) {
        super(x, y, width, height, color);
        this.waypoints = waypoints;
        this.targetWaypointIndex = 1;
        this.maxSpeed = 4.5 + Math.random() * 0.5; // Give bots slightly different speeds
    }

    update() {
        if (!this.waypoints || this.waypoints.length === 0) return;

        const target = this.waypoints[this.targetWaypointIndex];

        const dx = target.x - this.x;
        const dy = target.y - this.y;

        const angleToTarget = Math.atan2(dy, dx) + Math.PI / 2;

        let angleDifference = angleToTarget - this.angle;
        while (angleDifference < -Math.PI) angleDifference += 2 * Math.PI;
        while (angleDifference > Math.PI) angleDifference -= 2 * Math.PI;

        const fakeInput = { keys: ['ArrowUp'] };

        const turnThreshold = 0.1;
        if (angleDifference > turnThreshold) {
            fakeInput.keys.push('ArrowRight');
        } else if (angleDifference < -turnThreshold) {
            fakeInput.keys.push('ArrowLeft');
        }

        const distanceToTarget = Math.sqrt(dx * dx + dy * dy);
        if (distanceToTarget < 60) {
            this.targetWaypointIndex = (this.targetWaypointIndex + 1) % this.waypoints.length;
        }

        super.update(fakeInput);
    }
}

// --- ACHIEVEMENT MANAGER CLASS ---
// Handles unlocking and displaying achievements.
class AchievementManager {
    constructor() {
        this.achievements = {
            'FIRST_WIN': { name: 'Первая победа', unlocked: false, message: 'Достижение: Первая победа!' },
            'FAST_LAP': { name: 'Быстрый круг', unlocked: false, message: 'Достижение: Круг менее 20с!' }
        };
        this.notificationQueue = [];
    }

    unlock(key) {
        if (this.achievements[key] && !this.achievements[key].unlocked) {
            this.achievements[key].unlocked = true;
            this.showNotification(this.achievements[key].message);
        }
    }

    showNotification(message) {
        const notification = {
            message: message,
            startTime: Date.now(),
            duration: 3000 // 3 seconds
        };
        this.notificationQueue.push(notification);
    }

    draw(ctx) {
        this.notificationQueue = this.notificationQueue.filter(n => Date.now() - n.startTime < n.duration);

        if (this.notificationQueue.length > 0) {
            const currentNotification = this.notificationQueue[0];
            const alpha = 1.0 - (Date.now() - currentNotification.startTime) / currentNotification.duration;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.font = '20px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(currentNotification.message, ctx.canvas.width / 2, 40);
            ctx.restore();
        }
    }

    checkWin(winner) {
        if (winner === 'Игрок') {
            this.unlock('FIRST_WIN');
        }
    }

    checkLapTime(lapTime) {
        if (lapTime < 20.0) {
            this.unlock('FAST_LAP');
        }
    }
}

// --- GAME CLASS ---
// Manages the main game loop, canvas, and all game objects.
class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.ctx = this.canvas.getContext('2d');

        this.input = new InputHandler();
        this.achievementManager = new AchievementManager();

        this.totalLaps = 3;
        this.raceStartTime = null;
        this.raceFinished = false;
        this.winner = null;

        const startX = this.width / 2 - 40;
        const startY = 120;
        this.playerCar = new Car(startX, startY, 30, 50, 'blue');
        this.playerCar.angle = -Math.PI / 2;

        this.waypoints = [];
        const trackWidth = 120;
        const centerX = this.width / 2;
        const centerY = this.height / 2;
        const outerRadiusX = this.width / 2 - 60;
        const outerRadiusY = this.height / 2 - 60;
        const innerRadiusX = outerRadiusX - trackWidth;
        const innerRadiusY = outerRadiusY - trackWidth;
        const waypointsRadiusX = (outerRadiusX + innerRadiusX) / 2;
        const waypointsRadiusY = (outerRadiusY + innerRadiusY) / 2;
        const numWaypoints = 36;

        for (let i = 0; i < numWaypoints; i++) {
            const angle = (i / numWaypoints) * 2 * Math.PI;
            const t = -angle + Math.PI / 2;
            const x = centerX + waypointsRadiusX * Math.cos(t);
            const y = centerY + waypointsRadiusY * Math.sin(t);
            this.waypoints.push({ x, y });
        }

        this.bots = [];
        const botColors = ['red', 'green', 'purple'];
        const numBots = 3;
        for (let i = 0; i < numBots; i++) {
            const botStartX = this.width / 2 + (i * 40);
            const botStartY = 120;
            const bot = new BotCar(botStartX, botStartY, 30, 50, botColors[i], this.waypoints);
            bot.angle = -Math.PI / 2;
            this.bots.push(bot);
        }

        this.gameObjects = [this.playerCar, ...this.bots];
    }

    drawTrack() {
        const ctx = this.ctx;
        const width = this.width;
        const height = this.height;
        const trackWidth = 120;
        const centerX = width / 2;
        const centerY = height / 2;
        const outerRadiusX = width / 2 - 60;
        const outerRadiusY = height / 2 - 60;
        const innerRadiusX = outerRadiusX - trackWidth;
        const innerRadiusY = outerRadiusY - trackWidth;

        ctx.fillStyle = '#AAA';
        ctx.fillRect(0, 0, width, height);
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, innerRadiusX, innerRadiusY, 0, 0, 2 * Math.PI);
        ctx.fillStyle = '#6B8E23';
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - outerRadiusY);
        ctx.lineTo(centerX, centerY - innerRadiusY);
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 10;
        ctx.setLineDash([20, 10]);
        ctx.stroke();
        ctx.restore();
    }

    updateRace() {
        if (this.raceFinished) return;

        if (!this.raceStartTime && this.playerCar.speed !== 0) {
            this.raceStartTime = Date.now();
        }
        if (!this.raceStartTime) return;

        const centerX = this.width / 2;
        const centerY = this.height / 2;

        this.gameObjects.forEach(car => {
            if (car.y > centerY) {
                car.canCompleteLap = true;
            }

            if (car.canCompleteLap && car.x > centerX && car.y < centerY) {
                car.laps++;
                car.canCompleteLap = false;

                const now = Date.now();
                const totalRaceTime = (now - this.raceStartTime) / 1000;
                const totalTimeOfPreviousLaps = car.lapTimes.reduce((sum, time) => sum + time, 0);
                const currentLapTime = totalRaceTime - totalTimeOfPreviousLaps;
                car.lapTimes.push(currentLapTime);

                if (car === this.playerCar) {
                    this.achievementManager.checkLapTime(currentLapTime);
                }

                if (!this.raceFinished && car.laps >= this.totalLaps) {
                    this.raceFinished = true;
                    if (car.color === 'blue') {
                        this.winner = 'Игрок';
                    } else {
                        const winnerColor = car.color.charAt(0).toUpperCase() + car.color.slice(1);
                        this.winner = `${winnerColor} Бот`;
                    }
                    this.achievementManager.checkWin(this.winner);
                }
            }
        });
    }

    drawUI() {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = 'black';
        ctx.font = '24px Arial';

        ctx.fillText(`Круг: ${this.playerCar.laps} / ${this.totalLaps}`, 20, 40);

        if (this.raceStartTime && !this.raceFinished) {
            const elapsedTime = ((Date.now() - this.raceStartTime) / 1000).toFixed(2);
            ctx.fillText(`Время: ${elapsedTime}с`, 20, 70);
        }

        if (this.playerCar.lapTimes.length > 0) {
            const lastLap = this.playerCar.lapTimes[this.playerCar.lapTimes.length - 1].toFixed(2);
            ctx.fillText(`Прошлый круг: ${lastLap}с`, 20, 100);
        }

        if (this.raceFinished) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(0, 0, this.width, this.height);

            ctx.fillStyle = 'white';
            ctx.textAlign = 'center';
            ctx.font = '60px Arial';
            ctx.fillText(`${this.winner} победил!`, this.width / 2, this.height / 2);
        }
        ctx.restore();
    }

    update() {
        if (!this.raceFinished) {
            this.playerCar.update(this.input);
            this.bots.forEach(bot => bot.update());
        }
        this.updateRace();
    }

    draw() {
        this.drawTrack();
        this.gameObjects.forEach(obj => obj.draw(this.ctx));
        this.drawUI();
        this.achievementManager.draw(this.ctx);
    }
}

// --- GAME SETUP & LOOP ---
// Ensures the canvas is loaded before the game starts.
window.addEventListener('load', function() {
    const canvas = document.getElementById('gameCanvas');
    const game = new Game(canvas);

    function animate() {
        game.update();
        game.draw();
        requestAnimationFrame(animate);
    }

    animate();
});
