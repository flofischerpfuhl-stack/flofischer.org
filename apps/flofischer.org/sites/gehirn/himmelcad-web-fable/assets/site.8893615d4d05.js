const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');


const videos = [...document.querySelectorAll('video[data-in-view]')];
if (videos.length && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting && !reducedMotion.matches) video.play().catch(() => {});
        else video.pause();
      }
    },
    { rootMargin: '100px' },
  );
  videos.forEach((video) => observer.observe(video));
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    await navigator.clipboard.writeText(button.dataset.copy || '');
    button.textContent = 'Copied';
  });
}
