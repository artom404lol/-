// Get canvas and context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- INPUT HANDLER ---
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
class Car {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;

        // Physics properties
        this.speed = 0;
        this.acceleration = 0.2;
        this.maxSpeed = 5;
        this.friction = 0.05;
        this.angle = 0;
        this.turnSpeed = 0.03;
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
        context.fillStyle = 'blue';
        context.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        context.restore();
    }
}

// --- GAME SETUP ---
const input = new InputHandler();
const car = new Car(canvas.width / 2, canvas.height / 2, 30, 50);

// --- GAME LOOP ---
function animate() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update and draw car
    car.update(input);
    car.draw(ctx);

    // Request next frame
    requestAnimationFrame(animate);
}

// Start the game loop
animate();
