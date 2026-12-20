import { outlinePath } from './bud-outline.js';

// Two views of recorded development. All times are movie seconds, not biological time.
const trials = [...document.querySelectorAll('.trial')];

function prepareTrial(trial) {
  const video = trial.querySelector('video');
  const scope = trial.querySelector('.scope');
  const reveal = trial.querySelector('.reveal');
  const restart = trial.querySelector('.restart');
  const scrub = trial.querySelector('.scrub');
  const seek = scrub.querySelector('input');
  const prediction = trial.querySelector('.prediction');
  const observation = trial.querySelector('.observation');
  const finding = trial.querySelector('.finding');
  const ring = trial.querySelector('.outcomes, .observed');
  const failure = trial.querySelector('.video-error');
  const choices = [...trial.querySelectorAll('input[type=radio]')];
  const pins = [...trial.querySelectorAll('.pin')];
  const rim = trial.querySelector('.rim');
  const markers = rim && setupMarks(trial, scope, rim, updateChoice);
  const start = Number(video.dataset.start);
  let end, frame;
  let completionReported = false;

  // Tap either a letter or its bud.
  function place(event) {
    if (!trial.classList.contains('predicting') || !trial.classList.contains('ready')) return;
    const bounds = scope.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * video.width;
    const y = (event.clientY - bounds.top) / bounds.height * video.height;
    const distance = p => Math.hypot(p.x - x, p.y - y);
    const points = [...scope.querySelectorAll('circle')];
    const distances = points.map((point, i) => Math.min(
      distance({ x: point.cx.baseVal.value, y: point.cy.baseVal.value }),
      distance({ x: parseFloat(pins[i].style.left) / 100 * video.width, y: parseFloat(pins[i].style.top) / 100 * video.height })
    ));
    const closest = Math.min(...distances);
    if (closest > 70) return;
    choices[distances.indexOf(closest)].checked = true;
    updateChoice();
  }

  function updateChoice() {
    pins.forEach((pin, i) => pin.classList.toggle('selected', choices[i].checked));
    const hasPrediction = markers ? markers.hasMarks : choices.some(c => c.checked);
    reveal.disabled = !trial.classList.contains('ready') || !hasPrediction || video.error !== null;
  }

  function ready() {
    trial.classList.add('ready');
    markers?.ready();
    reveal.textContent = 'Watch what happens';
    updateChoice();
  }

  function reset() {
    trial.classList.add('predicting');
    trial.classList.remove('ready');
    prediction.hidden = false;
    for (const el of [ring, observation, finding, scrub, failure]) el.hidden = true;
    if (restart) restart.hidden = true;
    reveal.disabled = true;
    reveal.textContent = 'Loading movie…';
    seek.value = 0;
    choices.forEach(c => { c.checked = false; });
    markers?.reset();
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !video.error) rewind();
    else {
      video.preload = 'auto';
      video.load();
    }
  }

  function rewind() {
    end = Number(video.dataset.end) || video.duration;
    if (video.currentTime === start && !video.seeking) ready();
    else {
      video.addEventListener('seeked', ready, { once: true });
      video.currentTime = start;
    }
  }

  function stop() {
    cancelAnimationFrame(frame);
    video.pause();
    reveal.textContent = 'Continue';
  }

  function finish() {
    stop();
    if (Math.abs(video.currentTime - end) > .001) video.currentTime = end;
    seek.value = 100;
    ring.hidden = finding.hidden = scrub.hidden = false;
    if (restart) restart.hidden = false;
    reveal.textContent = 'Replay';

    // Count the first result for each exercise, including across replays and Start over.
    if (prediction.hidden && !completionReported) {
      completionReported = true;
      window.gtag?.('event', markers ? 'branching_bud_complete' : 'branching_gland_complete');
    }
  }

  function follow() {
    if (video.currentTime >= end || video.ended) return finish();
    seek.value = 100 * (video.currentTime - start) / (end - start);
    if (!video.paused) frame = requestAnimationFrame(follow);
  }

  function play() {
    if (video.currentTime >= end - .005 || video.ended) video.currentTime = start;
    video.playbackRate = Number(video.dataset.rate) || 1;
    ring.hidden = true;
    reveal.textContent = 'Pause';
    video.play().then(follow).catch(error => {
      if (error.name === 'AbortError') return;
      stop();
      // Keep the recording explorable if the browser declines playback.
      scrub.hidden = false;
      reveal.textContent = 'Play';
    });
  }

  reveal.addEventListener('click', () => {
    if (!video.paused) return stop();
    if (!prediction.hidden) {
      trial.classList.remove('predicting');
      const guess = markers ? markers.finish() : 'Your prediction · ' + choices.find(c => c.checked).value;
      trial.querySelector('.guess').textContent = guess;
      prediction.hidden = true;
      observation.hidden = false;
    }
    // Recenter the film only when a small screen has put part of it out of sight.
    if (scope.getBoundingClientRect().top < document.querySelector('.mast').offsetHeight) {
      scope.scrollIntoView({ block: 'start' });
    }
    play();
  });
  seek.addEventListener('input', () => {
    stop();
    if (seek.valueAsNumber === 100) return finish();
    ring.hidden = true;
    video.currentTime = start + (end - start) * seek.valueAsNumber / 100;
    if (seek.valueAsNumber === 0) reveal.textContent = 'Play';
  });
  if (!markers) {
    scope.addEventListener('click', place);
    prediction.addEventListener('input', updateChoice);
  }
  video.addEventListener('loadeddata', rewind);
  video.addEventListener('ended', finish);
  video.addEventListener('error', () => {
    failure.hidden = false;
    reveal.disabled = true;
    reveal.textContent = 'Movie unavailable';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !video.paused) stop();
  });
  return {
    reset,
    hide() {
      if (!video.paused) stop();
      trial.hidden = true;
    }
  };
}

// Visitor marks are fractions of the original open curve. They never follow the
// tissue or snap to the two observed clefts in the final frame.
function setupMarks(trial, scope, rim, onChange) {
  const layer = trial.querySelector('.marks');
  const slider = trial.querySelector('#placement');
  const remove = trial.querySelector('.remove-mark');
  const add = trial.querySelector('.add-mark');
  const count = trial.querySelector('.count');
  const label = trial.querySelector('label[for=placement]');
  const steps = slider.max / slider.step;
  let edge, selected;
  const marks = [];
  rim.setAttribute('d', outlinePath(JSON.parse(rim.dataset.points)));

  function select(mark) {
    selected = mark;
    count.textContent = marks.length === 1 ? '1 mark' : marks.length + ' marks';
    remove.disabled = !mark;
    onChange();
    slider.parentElement.hidden = !mark;
    marks.forEach((m, i) => {
      m.button.textContent = i + 1;
      m.button.setAttribute('aria-label', 'Select mark ' + (i + 1));
      m.button.setAttribute('aria-pressed', m === mark);
    });
    if (mark) {
      label.textContent = 'Mark ' + (marks.indexOf(mark) + 1);
      move(mark.position);
    }
  }

  function move(position) {
    selected.position = position;
    const p = edge[position];
    selected.button.style.left = (p.x / 486 * 100) + '%';
    selected.button.style.top = (p.y / 500 * 100) + '%';
    slider.value = position * slider.step;
    slider.setAttribute('aria-valuetext', slider.value + '% along the bud outline');
  }

  function nearest(event) {
    const bounds = scope.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * 486;
    const y = (event.clientY - bounds.top) / bounds.height * 500;
    const distances = edge.map(p => Math.hypot(p.x - x, p.y - y));
    const distance = Math.min(...distances);
    return { position: distances.indexOf(distance), distance };
  }

  function insert(position) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mark';
    const mark = { button, position };
    marks.push(mark);
    layer.append(button);
    select(mark);
    button.addEventListener('click', () => select(mark));
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      select(mark);
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (button.hasPointerCapture(event.pointerId)) move(nearest(event).position);
    });
  }

  scope.addEventListener('click', event => {
    if (event.target.closest('.mark') || !trial.matches('.ready.predicting')) return;
    const { position, distance } = nearest(event);
    if (distance < 35) insert(position);
  });
  add.addEventListener('click', () => {
    // Put keyboard-added marks in the largest open gap.
    const positions = marks.map(m => m.position).sort((a, b) => a - b);
    if (!positions.length) return insert(Math.round(steps / 10));
    positions.unshift(0);
    positions.push(steps);
    let largest = 0, midpoint;
    for (let i = 1; i < positions.length; i++) {
      const gap = positions[i] - positions[i - 1];
      if (gap > largest) {
        largest = gap;
        midpoint = Math.round(positions[i - 1] + gap / 2);
      }
    }
    insert(midpoint);
  });
  slider.addEventListener('input', () => move(Math.round(slider.valueAsNumber / slider.step)));
  remove.addEventListener('click', () => {
    selected.button.remove();
    marks.splice(marks.indexOf(selected), 1);
    select(marks[marks.length - 1]);
  });

  return {
    get hasMarks() { return marks.length > 0; },
    reset() {
      layer.replaceChildren();
      marks.length = 0;
      select(null);
      layer.inert = false;
      add.disabled = true;
    },
    ready() {
      const length = rim.getTotalLength();
      edge = Array.from({ length: steps + 1 }, (_, i) => rim.getPointAtLength(i * length / steps));
      add.disabled = false;
    },
    finish() {
      layer.inert = true;
      return 'Your prediction · ' + marks.length + (marks.length === 1 ? ' cleft' : ' clefts');
    }
  };
}

// Navigation keeps predictions and paused frames. Only Start over resets both.
const players = new Map(trials.map(trial => [trial, prepareTrial(trial)]));
const visited = new Set();
let active;

function showTrial() {
  const target = trials.find(t => '#' + t.id === location.hash);
  // Leave other anchors, such as Skip to content, within the current exercise.
  if (active && location.hash && !target) return;
  const trial = target || trials[0];
  if (trial === active) return;
  if (active) players.get(active).hide();
  trial.hidden = false;
  if (!visited.has(trial)) {
    players.get(trial).reset();
    visited.add(trial);
  }
  if (active) {
    trial.querySelector('h2').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  active = trial;
}

document.querySelector('.restart').addEventListener('click', () => {
  visited.clear();
  location.hash = 'whole-gland';
});
window.addEventListener('hashchange', showTrial);
showTrial();
