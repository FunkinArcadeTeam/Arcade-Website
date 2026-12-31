// ========================================
// HEADER BGR
// ========================================

const canvas = document.querySelector("#nav-pattern");
const ctx = canvas.getContext("2d");

const text = "ARCADE";
const font = '100 30px "5by7", sans-serif';

const gap = 30;
const speed = 20; // pixels por segundo

let textWidth = 0;
let offset = 0;
let lastTime = 0;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.font = font;
  textWidth = ctx.measureText(text).width + gap;
}

function animate(time) {
  if (!lastTime) lastTime = time;

  const delta = (time - lastTime) / 1000;
  lastTime = time;

  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  offset = (offset + speed * delta) % textWidth;

  ctx.clearRect(0, 0, width, height);

  ctx.font = font;
  ctx.fillStyle = "#322f3c";
  ctx.textBaseline = "middle";

  const count = Math.ceil(width / textWidth) + 2;

  for (let i = 0; i < count; i++) {
    const x = i * textWidth - offset;

    ctx.fillText(text, x, height / 2);
  }

  requestAnimationFrame(animate);
}

document.fonts.ready.then(() => {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  requestAnimationFrame(animate);
});

// ========================================
// MOBILE HAMBURGER MENU
// ========================================

function initMobileMenu() {

    const menuButton = document.querySelector('.mobile-menu-toggle');
    const menuIcon = menuButton?.querySelector('.mobile-menu-icon');

    const navigation = document.querySelector('#main-navigation');

    if (!menuButton || !menuIcon || !navigation) return;


    // ========================================
    // ICONS
    // ========================================

    const hamburgerIcon = new URL(
        window.assetPath('assets/hamburger_icon.svg'),
        document.baseURI
    ).href;

    const closeIcon = new URL(
        window.assetPath('assets/hamburger_icon_X.svg'),
        document.baseURI
    ).href;


    // ========================================
    // MENU STATE
    // ========================================

    let isOpen = false;


    // ========================================
    // OPEN / CLOSE MENU
    // ========================================

    function openMenu() {

        isOpen = true;

        navigation.classList.add('is-open');

        menuIcon.src = closeIcon;

        menuButton.setAttribute('aria-expanded', 'true');
        menuButton.setAttribute('aria-label', 'Close navigation menu');

        navigation.setAttribute('aria-hidden', 'false');

    }


    function closeMenu() {

        isOpen = false;

        navigation.classList.remove('is-open');

        menuIcon.src = hamburgerIcon;

        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Open navigation menu');

        navigation.setAttribute('aria-hidden', 'true');

    }


    function toggleMenu() {

        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }

    }


    // ========================================
    // BUTTON CLICK
    // ========================================

    menuButton.addEventListener('click', toggleMenu);


    // ========================================
    // CLOSE WHEN CLICKING A LINK
    // ========================================

    navigation.addEventListener('click', event => {

        const link = event.target.closest('a');

        if (link) {
            closeMenu();
        }

    });


    // ========================================
    // CLOSE WHEN CLICKING OUTSIDE
    // ========================================

    document.addEventListener('click', event => {

        if (!isOpen) return;

        if (
            navigation.contains(event.target) ||
            menuButton.contains(event.target)
        ) {
            return;
        }

        closeMenu();

    });


    // ========================================
    // CLOSE WITH ESCAPE
    // ========================================

    document.addEventListener('keydown', event => {

        if (event.key === 'Escape' && isOpen) {

            closeMenu();

            menuButton.focus();

        }

    });


    // ========================================
    // RESET WHEN RESIZING
    // ========================================

    const mobileBreakpoint = window.matchMedia('(max-width: 581px)');

    mobileBreakpoint.addEventListener('change', event => {

        if (!event.matches) {
            closeMenu();
        }

    });


    // ========================================
    // INITIALIZE
    // ========================================

    closeMenu();

}


// ========================================
// INITIALIZE HEADER
// ========================================

initMobileMenu();