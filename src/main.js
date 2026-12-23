import { seedSampleExamData } from './sample-seed.js';

const appFontSizeStorageKey = 'appBaseFontSize';
const availableAppFontSizes = ['12', '14', '16', '18', '20', '22', '24'];
let appFontSize = '16';

try {
  const savedFontSize = localStorage.getItem(appFontSizeStorageKey);
  if (availableAppFontSizes.includes(savedFontSize)) appFontSize = savedFontSize;
} catch {
  // Keep the default size if browser storage is unavailable.
}

document.documentElement.style.setProperty('--app-base-font-size', `${appFontSize}px`);

const appFontSizeSelect = document.getElementById('app-font-size');
if (appFontSizeSelect) {
  appFontSizeSelect.value = appFontSize;
  appFontSizeSelect.addEventListener('change', () => {
    const selectedFontSize = appFontSizeSelect.value;
    if (!availableAppFontSizes.includes(selectedFontSize)) return;

    appFontSize = selectedFontSize;
    document.documentElement.style.setProperty('--app-base-font-size', `${appFontSize}px`);
    try {
      localStorage.setItem(appFontSizeStorageKey, appFontSize);
    } catch {
      // Apply the setting for this page even if it cannot be saved.
    }
  });
}

// Keep the fixed navbar outside the scroll container so the scrollbar stops at its top edge.
const fixedNavbar = document.querySelector('.navbar');
if (fixedNavbar) {
  document.documentElement.append(fixedNavbar);

  const syncNavbarScrollbarPadding = () => {
    const scrollbarProbe = document.createElement('div');
    scrollbarProbe.setAttribute('aria-hidden', 'true');
    scrollbarProbe.style.cssText = 'position:fixed;top:0;left:-200px;width:100px;height:100px;overflow:scroll;visibility:hidden;pointer-events:none;border:0;padding:0;';
    document.documentElement.append(scrollbarProbe);
    const scrollbarWidth = Math.max(0, scrollbarProbe.offsetWidth - scrollbarProbe.clientWidth);
    scrollbarProbe.remove();
    document.documentElement.style.setProperty('--navbar-scrollbar-padding', `${scrollbarWidth}px`);
  };

  syncNavbarScrollbarPadding();
  requestAnimationFrame(syncNavbarScrollbarPadding);
  window.addEventListener('resize', syncNavbarScrollbarPadding, { passive: true });
}

const stickyExamHeader = document.querySelector('.title-prompt.sticky');
const examSidebar = document.querySelector('.sidebar');
if (stickyExamHeader && examSidebar && fixedNavbar) {
  const syncSidebarBounds = () => {
    const headerHeight = stickyExamHeader.getBoundingClientRect().height;
    const navbarHeight = window.innerHeight - fixedNavbar.getBoundingClientRect().top;
    document.documentElement.style.setProperty('--sidebar-top', `${headerHeight}px`);
    document.documentElement.style.setProperty('--bottom-nav-height', `${navbarHeight}px`);
  };

  syncSidebarBounds();
  window.addEventListener('resize', syncSidebarBounds, { passive: true });
  if ('ResizeObserver' in window) {
    const sidebarBoundsObserver = new ResizeObserver(syncSidebarBounds);
    sidebarBoundsObserver.observe(stickyExamHeader);
    sidebarBoundsObserver.observe(fixedNavbar);
  }
}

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

function fitRotatedSceneCardImage(image) {
  const extraVerticalSpace = Math.max(0, (image.offsetWidth - image.offsetHeight) / 2);
  image.style.marginBlock = `${extraVerticalSpace}px`;
  image.style.transform = 'rotate(90deg)';
}

window.addEventListener('resize', () => {
  document.querySelectorAll('.nihss-scene-card-page .nihss-card-image.is-rotated')
    .forEach(fitRotatedSceneCardImage);
}, { passive: true });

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
  const nextRotation = currentRotation === 90 ? 0 : 90;
  const isSideways = nextRotation === 90;
  image.dataset.rotation = String(nextRotation);
  image.classList.toggle('is-rotated', isSideways);
  if (image.closest('.nihss-scene-card-page')) {
    if (isSideways) {
      fitRotatedSceneCardImage(image);
    } else {
      image.style.transform = 'rotate(0deg)';
      image.style.marginBlock = '';
    }
  } else {
    image.style.transform = `rotate(${nextRotation}deg)`;
    if (isSideways) {
      const extraVerticalSpace = Math.max(0, (image.offsetWidth - image.offsetHeight) / 2);
      image.style.marginBlock = `${extraVerticalSpace}px`;
    } else {
      image.style.marginBlock = '';
    }
  }
  const nativeIsPortrait = image.naturalHeight >= image.naturalWidth;
  const currentIsPortrait = nativeIsPortrait !== isSideways;
  button.setAttribute('aria-label', `Rotate card image to ${currentIsPortrait ? 'landscape' : 'portrait'}`);
});

document.addEventListener('DOMContentLoaded', seedSampleExamData);

const normalizePath = (pathname) => pathname.replace(/\/index\.html$/i, '/').replace(/\/+$/, '/') || '/';
document.querySelectorAll('.navbar a.active').forEach((link) => {
  const isCurrentPage = normalizePath(new URL(link.href, location.href).pathname) === normalizePath(location.pathname);
  link.setAttribute('aria-current', isCurrentPage ? 'page' : 'location');
});
