// effects.js
// Everything that reacts to the MOUSE lives here:
//   1. a soft glow that follows the cursor
//   2. a trail of glowing dots
//   3. cards that tilt toward the mouse and light up under it
//   4. the "New Task" button that is pulled a little toward the mouse (magnetic)
// It is separate from app.js, so the main logic stays easy to read.

(function () {
  // Skip these effects for people who prefer less motion.
  // (On a phone there is no mouse, so these events simply never fire.)
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  const glow = document.getElementById("cursorGlow");
  const canvas = document.getElementById("trail");
  const ctx = canvas.getContext("2d");

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let glowX = mouseX;
  let glowY = mouseY;
  const particles = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // ---- 1 + 2: remember the mouse position and drop particles ----
  let hue = 190;
  document.addEventListener("mousemove", (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    glow.style.opacity = 1;
    hue = (hue + 3) % 360;                       // slowly change color
    for (let i = 0; i < 2; i++) {
      particles.push({
        x: mouseX, y: mouseY,
        vx: (Math.random() - 0.5) * 1.5,         // small random speed
        vy: (Math.random() - 0.5) * 1.5,
        size: Math.random() * 3 + 2,
        life: 1,                                 // 1 = just born, 0 = gone
        hue: hue,
      });
    }
    if (particles.length > 140) particles.splice(0, particles.length - 140);
  });

  // Animation loop: runs about 60 times per second.
  function loop() {
    // The glow moves 12% of the way to the mouse each frame = smooth "lag".
    glowX += (mouseX - glowX) * 0.12;
    glowY += (mouseY - glowY) * 0.12;
    glow.style.transform = `translate(${glowX - 150}px, ${glowY - 150}px)`;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.03;                            // fade out
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${p.life})`;
      ctx.shadowBlur = 12;
      ctx.shadowColor = `hsl(${p.hue}, 95%, 65%)`;
      ctx.fill();
    }
    requestAnimationFrame(loop);
  }
  loop();

  // ---- 3: card tilt + light that follows the mouse inside the card ----
  const board = document.getElementById("board");
  board.addEventListener("mousemove", (event) => {
    const card = event.target.closest(".task");
    if (!card || card.classList.contains("dragging")) return;
    const box = card.getBoundingClientRect();
    const x = event.clientX - box.left;          // mouse position inside the card
    const y = event.clientY - box.top;
    const rotateY = (x / box.width - 0.5) * 10;  // -5deg ... +5deg
    const rotateX = (0.5 - y / box.height) * 10;
    card.style.setProperty("--mx", x + "px");
    card.style.setProperty("--my", y + "px");
    card.style.transform = `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(6px)`;
  });
  board.addEventListener("mouseout", (event) => {
    const card = event.target.closest(".task");
    if (card) card.style.transform = "";         // back to normal
  });

  // ---- 4: magnetic buttons ----
  document.querySelectorAll(".magnetic").forEach((button) => {
    button.addEventListener("mousemove", (event) => {
      const box = button.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      button.style.transform = `translate(${dx * 0.2}px, ${dy * 0.3}px)`;
    });
    button.addEventListener("mouseleave", () => (button.style.transform = ""));
  });
})();
