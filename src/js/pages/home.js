
export function homeJS() {
    (() => {
        // ========================================
// HERO VIDEO AUTOPLAY
// ========================================

const heroVideo = document.querySelector('.hero-video video');

if (heroVideo) {
    heroVideo.muted = true;
    heroVideo.defaultMuted = true;
    heroVideo.playsInline = true;
    heroVideo.setAttribute('muted', '');
    heroVideo.setAttribute('playsinline', '');
    heroVideo.setAttribute('webkit-playsinline', '');

    const playVideo = () => {
        const playPromise = heroVideo.play();

        if (playPromise !== undefined) {
            playPromise.catch(error => {
                console.warn('Video autoplay was blocked:', error);
            });
        }
    };

    if (heroVideo.readyState >= 2) {
        playVideo();
    } else {
        heroVideo.addEventListener('canplay', playVideo, {
            once: true
        });
    }
}

        // ========================================
        // CAROUSEL IMAGES
        // ========================================

        const carouselImages = [
            {
                src: window.assetPath('assets/placeholder-01.png'),
                alt: 'Sofa mode'
            },
            {
                src: window.assetPath('assets/placeholder-02.png'),
                alt: 'Arcade lobby'
            },
            {
                src: window.assetPath('assets/placeholder-03.png'),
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

        if (!slidesContainer || !dotsContainer) return;

        let currentIndex = 0;
        let autoplay;

        const horizontalScroll = window.matchMedia('(max-width: 990px)');

        // ========================================
        // GENERATE SLIDES & DOTS
        // ========================================

        carouselImages.forEach((image, index) => {
            const slide = document.createElement('img');

            slide.className = 'slide';
            slide.src = image.src;
            slide.alt = image.alt;
            slide.draggable = false;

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

            // Disable autoplay on horizontal scroll

            if (horizontalScroll.matches) return;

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
        // HORIZONTAL SCROLL - MOUSE DRAG
        // ========================================

        let isDragging = false;
        let hasDragged = false;
        let suppressNextClick = false;

        let dragStartX = 0;
        let scrollStart = 0;

        carousel.addEventListener('pointerdown', event => {
            if (!horizontalScroll.matches) return;
            if (event.pointerType !== 'mouse') return;
            if (event.button !== 0) return;

            isDragging = true;
            hasDragged = false;

            dragStartX = event.clientX;
            scrollStart = carousel.scrollLeft;

            carousel.classList.add('is-dragging');
        });

        document.addEventListener('pointermove', event => {
            if (!isDragging) return;

            const distance = event.clientX - dragStartX;

            if (Math.abs(distance) > 5) {
                hasDragged = true;
            }

            if (hasDragged) {
                carousel.scrollLeft = scrollStart - distance;
            }
        });

        document.addEventListener('pointerup', () => {
            if (!isDragging) return;

            isDragging = false;
            carousel.classList.remove('is-dragging');

            if (hasDragged) {
                suppressNextClick = true;

                // Prevent an accidental click after dragging

                setTimeout(() => {
                    suppressNextClick = false;
                }, 500);
            }
        });

        document.addEventListener('pointercancel', () => {
            isDragging = false;
            hasDragged = false;
            carousel.classList.remove('is-dragging');
        });

        // Prevent image clicks after dragging

        carousel.addEventListener('click', event => {
            if (!suppressNextClick) return;

            event.preventDefault();
            event.stopImmediatePropagation();

            suppressNextClick = false;
        }, true);

        // ========================================
        // RESPONSIVE BEHAVIOR
        // ========================================

        horizontalScroll.addEventListener('change', () => {
            isDragging = false;
            hasDragged = false;

            carousel.classList.remove('is-dragging');

            startAutoplay();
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
