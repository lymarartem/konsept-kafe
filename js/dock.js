// While the first-screen button is in view, the phone bar would only repeat it and cover the sign.
// Without this script the bar is simply always there.
const dock = document.querySelector('.dock');
const heroButton = document.querySelector('.hero .button');

if (dock && heroButton && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    dock.classList.toggle('is-away', entry.isIntersecting);
  }).observe(heroButton);
}
