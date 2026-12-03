import { seedSampleExamData } from './sample-seed.js';

// Register the service worker and update the UI with status.
const statusEl = document.getElementById('sw-status');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      if (statusEl) statusEl.textContent = `Service worker: registered (scope: ${reg.scope})`;
      console.log('Service worker registered:', reg);
    } catch (err) {
      if (statusEl) statusEl.textContent = 'Service worker: registration failed';
      console.error('Service worker registration failed:', err);
    }
  });
} else {
  if (statusEl) statusEl.textContent = 'Service worker: unsupported in this browser';
}

// Swipe-to-go-back functionality for mobile
let touchStartX = 0;
let touchEndX = 0;

document.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
}, false);

document.addEventListener('touchend', (e) => {
  touchEndX = e.changedTouches[0].screenX;
  handleSwipe();
}, false);

function handleSwipe() {
  const swipeThreshold = 75; // minimum distance in pixels for a swipe
  const swipeDistance = touchStartX - touchEndX;
  
  // Left swipe (touchStartX > touchEndX, moving from right to left)
  if (swipeDistance > swipeThreshold) {
    history.back();
  }
}

// Rotate NIHSS card images without affecting the original image file.
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('[data-nihss-rotate]');
  if (!button) return;

  const cardContainer = button.closest('.page-contents-card');
  const image = cardContainer?.querySelector('.nihss-card-image');
  if (!image) return;

  const currentRotation = Number(image.dataset.rotation || 0);
  const nextRotation = (currentRotation + 90) % 360;
  const isSideways = nextRotation === 90 || nextRotation === 270;
  image.dataset.rotation = String(nextRotation);
  image.classList.toggle('is-rotated', isSideways);
  image.style.transform = `rotate(${nextRotation}deg)`;
  if (isSideways) {
    const extraVerticalSpace = Math.max(0, (image.offsetWidth - image.offsetHeight) / 2);
    image.style.marginBlock = `${extraVerticalSpace}px`;
  } else {
    image.style.marginBlock = '';
  }
  button.setAttribute('aria-label', `Rotate card image 90 degrees clockwise. Current rotation: ${nextRotation} degrees`);
});

document.addEventListener('DOMContentLoaded', seedSampleExamData);
