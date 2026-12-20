// Keep a readable fallback if scripts are blocked.
for (const contact of document.querySelectorAll('[data-lab-email]')) {
  const address = contact.textContent.trim().replace(' {at} ', '@');
  const link = document.createElement('a');
  link.href = 'mailto:' + address;
  link.textContent = address;
  contact.replaceWith(link);
}

// Without JS the navigation links and native video controls still work.
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const smallScreen = window.matchMedia('(max-width: 58rem)');
function setMenu(open) {
  menu.hidden = !smallScreen.matches;
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
  nav.hidden = smallScreen.matches && !open;
}
setMenu(false);
smallScreen.addEventListener('change', () => setMenu(false));
menu.addEventListener('click', () => setMenu(nav.hidden));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
function closeMenuOutside(event) {
  if (menu.hidden || nav.hidden || menu.contains(event.target) || nav.contains(event.target)) return;
  setMenu(false);
}
document.addEventListener('pointerdown', closeMenuOutside);
document.addEventListener('focusin', closeMenuOutside);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});

const movies = [...document.querySelectorAll('.movie video')];
function stopMovies(except) {
  for (const video of movies) if (video !== except && !video.paused) video.pause();
}
// Arm autoplay once. A resize or rotation must never rearm it.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const mast = document.querySelector('.mast');
let pendingPreview = reducedMotion.matches ? null : movies[0];
let visibility;

function observeMovies() {
  // Require 70% of the movie or, on short screens, 70% of the space
  // below the sticky header. Observer thresholds are fractions of the movie.
  const headerHeight = mast.offsetHeight;
  const available = Math.max(0, document.documentElement.clientHeight - headerHeight);
  const movieHeight = Math.max(1, movies[0].getBoundingClientRect().height);
  const startAt = 0.7 * Math.min(1, available / movieHeight);

  visibility?.disconnect();
  visibility = new IntersectionObserver((entries, observer) => {
    if (observer !== visibility) return;
    for (const entry of entries) {
      const video = entry.target;
      if (!entry.isIntersecting || !entry.intersectionRect.height) {
        if (!video.paused) video.pause();
        continue;
      }
      if (video !== pendingPreview || document.hidden || entry.intersectionRatio < startAt) continue;
      pendingPreview = null;
      // A browser may block automatic playback. Leave the Play control available.
      video.play().catch(() => {});
    }
  }, { rootMargin: `-${headerHeight}px 0px 0px 0px`, threshold: [0, startAt] });
  movies.forEach(video => visibility.observe(video));
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopMovies();
  else if (pendingPreview && visibility) observeMovies();
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    pendingPreview = null;
    stopMovies();
  }
});

function timeLabel(seconds) {
  const time = Math.max(0, Math.round(seconds));
  return Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0');
}
function setupMovie(video) {
  const bar = video.parentElement.querySelector('.transport');
  const play = bar.querySelector('.play');
  const seek = bar.querySelector('input');
  const clock = bar.querySelector('output');
  const full = bar.querySelector('.fullscreen');
  const name = video.getAttribute('aria-label');
  const updateTime = () => {
    if (!Number.isFinite(video.duration)) return;
    seek.max = video.duration;
    seek.value = video.currentTime;
    seek.setAttribute('aria-valuetext', timeLabel(video.currentTime) + ' of ' + timeLabel(video.duration));
    clock.value = timeLabel(video.duration - video.currentTime);
  };
  const updatePlayer = () => {
    const playing = !video.paused && !video.ended;
    play.classList.toggle('playing', playing);
    play.textContent = playing ? 'Pause' : video.ended ? 'Replay' : 'Play';
    play.setAttribute('aria-label', play.textContent + ' ' + name);
  };
  const fallback = () => {
    video.controls = true;
    video.classList.remove('enhanced');
    bar.hidden = true;
  };
  const toggle = () => {
    if (video.controls) return;
    if (video.paused) video.play().catch(error => {
      if (error.name !== 'AbortError') fallback();
    });
    else video.pause();
  };
  video.addEventListener('play', () => {
    if (pendingPreview === video) pendingPreview = null;
    if (!video.paused) stopMovies(video);
    updatePlayer();
  });
  video.addEventListener('seeked', updatePlayer);
  video.addEventListener('pause', updatePlayer);
  video.addEventListener('ended', updatePlayer);
  video.addEventListener('loadedmetadata', updateTime);
  video.addEventListener('timeupdate', updateTime);
  video.addEventListener('error', fallback);
  seek.addEventListener('input', () => {
    if (pendingPreview === video) pendingPreview = null;
    // A seek can be the first interaction. Load metadata before seeking.
    const position = Number(seek.value);
    if (video.readyState) video.currentTime = position;
    else {
      video.addEventListener('loadedmetadata', () => { video.currentTime = position; }, { once: true });
      if (video.networkState !== HTMLMediaElement.NETWORK_LOADING) video.load();
    }
  });
  play.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  if (video.requestFullscreen && document.fullscreenEnabled) {
    full.addEventListener('click', async () => {
      try { await video.requestFullscreen(); } catch { fallback(); }
    });
    video.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video; });
  } else if (video.webkitEnterFullscreen) {
    full.addEventListener('click', () => {
      if (video.readyState) video.webkitEnterFullscreen();
      else { fallback(); video.load(); }
    });
  } else full.hidden = true;
  video.controls = false;
  video.classList.add('enhanced');
  bar.hidden = false;
  updatePlayer();
}
movies.forEach(setupMovie);
if (movies.length && 'IntersectionObserver' in window) {
  observeMovies();
  window.addEventListener('resize', observeMovies);
  // The poster or video metadata can change the movie height after layout.
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(observeMovies);
    sizes.observe(movies[0]);
    sizes.observe(mast);
  }
}

// Measure the invitation independently of movie playback and motion preferences.
const predictionLink = document.querySelector('.try-branching');
if (predictionLink && typeof window.gtag === 'function') {
  let viewed = false;
  let observer;

  function recordView() {
    if (viewed || document.hidden) return;
    viewed = true;
    observer?.disconnect();
    document.removeEventListener('visibilitychange', observeLink);
    window.gtag('event', 'branching_link_view');
  }

  function observeLink() {
    observer.disconnect();
    if (!document.hidden) observer.observe(predictionLink);
  }

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= .5)) recordView();
    }, { threshold: .5, rootMargin: `-${mast.offsetHeight}px 0px 0px` });
    document.addEventListener('visibilitychange', observeLink);
    observeLink();
  }

  function recordClick() {
    // A quick click can precede the first visibility callback.
    recordView();
    window.gtag('event', 'branching_link_click');
  }
  predictionLink.addEventListener('click', recordClick);
  predictionLink.addEventListener('auxclick', event => {
    if (event.button === 1) recordClick();
  });
}

// Cue the prediction link after a full viewing, with one reminder 30 seconds later.
const overviewMovie = document.querySelector('#view-overview video');
const predictionArrow = predictionLink?.querySelector('span');
if (overviewMovie && predictionArrow) {
  const clearCue = () => predictionArrow.classList.remove('cue');
  predictionArrow.addEventListener('animationend', clearCue);
  predictionArrow.addEventListener('animationcancel', clearCue);

  function nudge() {
    if (reducedMotion.matches || document.hidden || !overviewMovie.paused ||
        document.fullscreenElement || overviewMovie.webkitDisplayingFullscreen) return;
    predictionArrow.classList.add('cue');
  }

  function startCues() {
    nudge();
    // Skip the reminder if the visitor has moved on. Don't queue it for later.
    window.setTimeout(() => {
      const { top, bottom } = predictionArrow.getBoundingClientRect();
      if (top >= mast.offsetHeight && bottom <= window.innerHeight) nudge();
    }, 30000);
  }

  function cueWhenVisible() {
    if (reducedMotion.matches) return;
    if (!('IntersectionObserver' in window)) return startCues();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .9) return;
      observer.disconnect();
      startCues();
    }, { threshold: .9, rootMargin: `-${mast.offsetHeight}px 0px 0px` });
    observer.observe(predictionArrow);
  }
  overviewMovie.addEventListener('ended', function onComplete() {
    // Ignore a jump to the end. Allow for small differences in media timestamps.
    const played = overviewMovie.played;
    if (!played.length || played.start(0) > .1 || played.end(0) < overviewMovie.duration - .1) return;
    overviewMovie.removeEventListener('ended', onComplete);
    if (document.fullscreenElement === overviewMovie) {
      overviewMovie.addEventListener('fullscreenchange', cueWhenVisible, { once: true });
    } else if (overviewMovie.webkitDisplayingFullscreen) {
      overviewMovie.addEventListener('webkitendfullscreen', cueWhenVisible, { once: true });
    } else cueWhenVisible();
  });
}

if (document.getElementById('research')) {
  // Retain bookmarks to the original publications section.
  if (location.hash === '#publications') location.replace(document.getElementById('publications').href);
  const sections = [...nav.querySelectorAll('a')].filter(link => link.hash);
  const updateSection = () => {
    const nearEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    // The opening statement introduces Research above its anchor.
    let visible = sections[0];
    for (const link of sections) {
      const top = document.getElementById(link.hash.slice(1))?.getBoundingClientRect().top;
      if (top <= 140 || nearEnd) visible = link;
      // Resources and Contact can both be visible at the end of the page.
      if (nearEnd && top >= 0 && link.hash === location.hash) break;
    }
    for (const link of sections) {
      if (link === visible) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  window.addEventListener('scroll', updateSection, { passive: true });
  window.addEventListener('hashchange', updateSection);
  window.addEventListener('resize', updateSection);
  updateSection();
}

const dialog = document.querySelector('.lightbox');
if (dialog?.showModal) {
  const photos = [...document.querySelectorAll('.photos a')];
  const image = dialog.querySelector('img');
  const caption = dialog.querySelector('figcaption');
  const count = dialog.querySelector('.gallery-controls span');
  let current = 0;
  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const item = photos[current];
    image.src = item.href;
    image.alt = caption.textContent = item.querySelector('img').alt;
    count.textContent = (current + 1) + ' / ' + photos.length;
  }
  photos.forEach((item, index) => item.addEventListener('click', event => {
    event.preventDefault();
    stopMovies();
    showPhoto(index);
    dialog.showModal();
  }));
  dialog.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => showPhoto(current + Number(button.dataset.step)));
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showPhoto(current - 1);
    if (event.key === 'ArrowRight') showPhoto(current + 1);
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}
