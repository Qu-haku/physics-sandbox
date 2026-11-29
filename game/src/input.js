import { WIDTH, HEIGHT, TOOLS } from './config.js';

export function connectInput(canvas, view, game, actions) {
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * canvas.width / rect.width - view.x) / view.scale,
      y: ((event.clientY - rect.top) * canvas.height / rect.height - view.y) / view.scale
    };
  }

  canvas.addEventListener('pointermove', event => {
    game.pointer = point(event);
    const hit = actions.hit(game.pointer);
    canvas.style.cursor = hit ? 'pointer' : actions.inYard(game.pointer) && game.phase === 'play' ? 'crosshair' : 'default';
  });
  canvas.addEventListener('pointerleave', () => {
    if (!game.drag) game.pointer = null;
  });
  canvas.addEventListener('pointerdown', event => {
    actions.unlock();
    game.pointer = point(event);
    if (event.button !== 0 || game.frozen) return;
    const hit = actions.hit(game.pointer);
    if (hit) return hit.run();
    if (game.phase === 'title') return actions.start(0);
    if (game.phase === 'play' && actions.inYard(game.pointer)) {
      game.drag = { ...game.pointer };
      canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener('pointerup', event => {
    if (event.button !== 0 || !game.drag) return;
    game.pointer = point(event);
    const start = game.drag;
    game.drag = null;
    if (actions.inYard(game.pointer)) actions.place(start, game.pointer);
  });
  canvas.addEventListener('pointercancel', () => { game.drag = null; });
  canvas.addEventListener('contextmenu', event => {
    event.preventDefault();
    if (game.phase === 'play' && !game.frozen) actions.erase(point(event));
  });
  canvas.addEventListener('wheel', event => {
    if (game.phase !== 'play' || !actions.inYard(point(event)) || game.frozen) return;
    event.preventDefault();
    game.scale = Math.max(.55, Math.min(2.25, game.scale * (event.deltaY > 0 ? .9 : 1.11)));
  }, { passive: false });

  window.addEventListener('keydown', event => {
    if (game.frozen || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if ([' ', 'delete', 'enter', 'tab'].includes(key) && key !== 'tab') event.preventDefault();
    if (event.repeat) return;
    actions.unlock();
    if (key === 'm') return actions.mute();
    if (game.phase === 'title') {
      if (key === 'enter' || key === ' ') actions.start(0);
      return;
    }
    if (game.phase === 'confirm') {
      if (key === 'enter') actions.clear();
      if (key === 'escape') actions.resume();
      return;
    }
    if (game.phase === 'done') {
      if (key === 'enter') actions.next();
      if (key === 'escape') actions.keep();
      if (key === 'backspace') actions.restart();
      return;
    }
    const tool = Number(key) - 1;
    if (TOOLS[tool]) actions.select(tool);
    if (key === 'delete' && game.pointer) actions.erase(game.pointer);
    if (key === ' ') actions.fire();
    if (key === 'p') actions.pause();
    if (key === 'g') actions.grid();
    if (key === 'c') actions.confirm();
    if (key === 'r') game.rotation = (game.rotation + Math.PI / 12) % (Math.PI * 2);
    if (key === 'enter' && game.job.index === 2) actions.invoice();
    if (key === 'escape') game.drag = null;
  });
}

export function fitCanvas(canvas, view) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  view.scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
  view.x = (canvas.width - WIDTH * view.scale) / 2;
  view.y = (canvas.height - HEIGHT * view.scale) / 2;
}
