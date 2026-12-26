
export function homeJS() {
    (() => {
    // ========================================
    // CAROUSEL IMAGES
    // ========================================

    const carouselImages = [
        {
        src: '/Arcade-Website/assets/placeholder-01.png',
        alt: 'Sofa mode'
        },
        {
        src: '/Arcade-Website/assets/placeholder-02.png',
        alt: 'Arcade lobby'
        },
        {
        src: '/Arcade-Website/assets/placeholder-03.png',
        alt: 'Money selection'
        }
    ];


    // ========================================
    // CAROUSEL ELEMENTS
    // ========================================

    const carousel = document.querySelector('[data-carousel]');

    if (!carousel || !carouselImages.length) return;

    const slidesContainer = carousel.querySelector('.slides');
    const dotsContainer = carousel.querySelector('.carousel-dots');

    const preview = document.querySelector('.preview-image');

    const nextButton = document.querySelector('.next-slide');
    const prevButton = document.querySelector('.prev-slide');

    let currentIndex = 0;
    let autoplay;


    // ========================================
    // GENERATE SLIDES & DOTS
    // ========================================

    carouselImages.forEach((image, index) => {
        const slide = document.createElement('img');

        slide.className = 'slide';
        slide.src = image.src;
        slide.alt = image.alt;

        slidesContainer.appendChild(slide);

        const dot = document.createElement('button');

        dot.className = 'dot';
        dot.type = 'button';

        dot.setAttribute(
        'aria-label',
        `Show screenshot ${index + 1}`
        );

        dotsContainer.appendChild(dot);
    });


    const slides = [...slidesContainer.querySelectorAll('.slide')];
    const dots = [...dotsContainer.querySelectorAll('.dot')];


    // ========================================
    // SHOW SLIDE
    // ========================================

    function showSlide(index) {
        currentIndex = (index + slides.length) % slides.length;

        // Active slide

        slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === currentIndex);
        });

        // Active dot

        dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentIndex);

        dot.setAttribute(
            'aria-current',
            i === currentIndex ? 'true' : 'false'
        );
        });

        // Preview image

        if (preview) {
        const nextIndex = (currentIndex + 1) % slides.length;
        const nextImage = carouselImages[nextIndex];

        preview.src = nextImage.src;
        preview.alt = `Preview: ${nextImage.alt}`;
        }
    }


    // ========================================
    // AUTOPLAY
    // ========================================

    function startAutoplay() {
        clearInterval(autoplay);

        autoplay = setInterval(() => {
        showSlide(currentIndex + 1);
        }, 5500);
    }


    // ========================================
    // NAVIGATION
    // ========================================

    function navigate(direction) {
        showSlide(currentIndex + direction);
        startAutoplay();
    }


    nextButton?.addEventListener('click', () => {
        navigate(1);
    });

    prevButton?.addEventListener('click', () => {
        navigate(-1);
    });


    // ========================================
    // DOTS
    // ========================================

    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
        showSlide(index);
        startAutoplay();
        });
    });


    // ========================================
    // MOUSE & KEYBOARD
    // ========================================

    carousel.addEventListener('mouseenter', () => {
        clearInterval(autoplay);
    });

    carousel.addEventListener('mouseleave', startAutoplay);

    carousel.addEventListener('keydown', event => {
        if (event.key === 'ArrowRight') navigate(1);
        if (event.key === 'ArrowLeft') navigate(-1);
    });


    // ========================================
    // IMAGE LIGHTBOX
    // ========================================

    const lightbox = document.querySelector('#imageLightbox');
    const lightboxImage = lightbox?.querySelector('.lightbox-image');
    const lightboxClose = lightbox?.querySelector('.lightbox-close');


    function openLightbox(image) {
        if (!lightbox || !lightboxImage) return;

        lightboxImage.src = image.src;
        lightboxImage.alt = image.alt;

        lightbox.classList.add('active');
        lightbox.setAttribute('aria-hidden', 'false');

        document.body.style.overflow = 'hidden';
    }


    function closeLightbox() {
        if (!lightbox || !lightboxImage) return;

        lightbox.classList.remove('active');
        lightbox.setAttribute('aria-hidden', 'true');

        document.body.style.overflow = '';

        lightboxImage.src = '';
    }


    // Open when clicking a carousel image

    slides.forEach(slide => {
        slide.addEventListener('click', () => {
        openLightbox(slide);
        });
    });


    // Close button

    lightboxClose?.addEventListener('click', closeLightbox);


    // Close when clicking outside the image

    lightbox?.addEventListener('click', event => {
        if (
        event.target === lightbox ||
        event.target === lightboxClose
        ) {
        closeLightbox();
        }
    });


    // Close with ESC

    document.addEventListener('keydown', event => {
        if (
        event.key === 'Escape' &&
        lightbox?.classList.contains('active')
        ) {
        closeLightbox();
        }
    });


    // ========================================
    // INITIALIZE
    // ========================================

    showSlide(0);
    startAutoplay();

    })();
}