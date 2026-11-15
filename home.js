document.addEventListener('DOMContentLoaded', () => {
  const carousel = document.getElementById('carousel');
  const nextBtn = document.getElementById('nextBtn');
  const prevBtn = document.getElementById('prevBtn');
  const firstCard = carousel.querySelector('.destination-card');

  if (!carousel || !nextBtn || !prevBtn || !firstCard) return;

  const style = getComputedStyle(carousel);
  const gap = parseFloat(style.gap) || 20; 
  const cardWidth = Math.round(firstCard.getBoundingClientRect().width + gap);
  const smoothDuration = 420; 

  carousel.style.scrollBehavior = 'smooth';

  function updateButtons() {
    const maxScrollLeft = carousel.scrollWidth - carousel.clientWidth;
    prevBtn.disabled = carousel.scrollLeft <= 5;
    nextBtn.disabled = carousel.scrollLeft >= maxScrollLeft - 5;
  }

  nextBtn.addEventListener('click', () => {
    carousel.scrollBy({ left: cardWidth, behavior: 'smooth' });

    setTimeout(updateButtons, smoothDuration);
  });

  prevBtn.addEventListener('click', () => {
    carousel.scrollBy({ left: -cardWidth, behavior: 'smooth' });
    setTimeout(updateButtons, smoothDuration);
  });


  carousel.addEventListener('scroll', () => {

    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(updateButtons);
    } else {
      updateButtons();
    }
  });

  updateButtons();

  carousel.setAttribute('tabindex', '0');
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      carousel.scrollBy({ left: cardWidth, behavior: 'smooth' });
      setTimeout(updateButtons, smoothDuration);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      carousel.scrollBy({ left: -cardWidth, behavior: 'smooth' });
      setTimeout(updateButtons, smoothDuration);
    }
  });
});