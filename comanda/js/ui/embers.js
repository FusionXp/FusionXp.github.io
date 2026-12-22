// Small sparks that rise over the cover photo. They stop when the cover is not on screen.

const COUNT = 34;

function createEmber(width, height, atBottom) {
  return {
    x: Math.random() * width,
    y: atBottom ? height + 10 : Math.random() * height,
    size: 0.6 + Math.random() * 2,
    speed: 0.25 + Math.random() * 0.8,
    sway: Math.random() * Math.PI * 2,
  };
}

export function startEmbers(canvas) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const context = canvas.getContext("2d");
  let embers = [];
  let running = false;

  function resize() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    embers = Array.from({ length: COUNT }, () => createEmber(canvas.width, canvas.height, false));
  }

  function draw() {
    if (!running) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    embers.forEach((ember, index) => {
      ember.y -= ember.speed;
      ember.sway += 0.02;
      ember.x += Math.sin(ember.sway) * 0.35;
      if (ember.y < -10) embers[index] = createEmber(canvas.width, canvas.height, true);
      const light = Math.max(0, ember.y / canvas.height);
      context.fillStyle = `rgb(255 ${130 + Math.round(ember.size * 35)} 50 / ${light * 0.85})`;
      context.beginPath();
      context.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      context.fill();
    });
    requestAnimationFrame(draw);
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    const wasRunning = running;
    running = entry.isIntersecting;
    if (running && !wasRunning) draw();
  }).observe(canvas);
}
