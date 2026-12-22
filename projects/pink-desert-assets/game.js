/* The page remains readable without downloading the Godot build. */
(() => {
  const start = document.getElementById('game-start');
  const stage = document.getElementById('game-stage');
  if (!start || !stage) return;
  start.hidden = false;
  start.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.title = 'The Pink Desert · 粉色沙漠网页版';
    frame.src = 'https://tomaiwon.github.io/jiaozhi/';
    frame.allow = 'fullscreen; gamepad';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    stage.replaceChildren(frame);
    frame.focus({preventScroll:true});
  }, {once:true});
})();
