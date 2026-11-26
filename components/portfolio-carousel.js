class PortfolioCarousel extends HTMLElement {
    connectedCallback() {
        const projects = JSON.parse(this.getAttribute('projects') || '[]');
        
        if (projects.length === 0) return;

        let currentIndex = 0;
        let autoplayInterval = null;

        this.innerHTML = `
            <style>
                .carousel-container {
                    position: relative;
                    overflow: hidden;
                    border-radius: 1.5rem;
                    cursor: grab;
                }

                .carousel-container.is-dragging,
                .carousel-container.is-dragging * {
                    cursor: grabbing;
                    -webkit-user-select: none;
                    user-select: none;
                }
                
                .carousel-wrapper {
                    display: flex;
                    transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
                    will-change: transform;
                }
                
                .carousel-slide {
                    min-width: 100%;
                    padding: 2rem;
                }

                .project-card {
                    background: white;
                    border-radius: 1.25rem;
                    overflow: hidden;
                    box-shadow:
                        0 10px 30px rgba(0, 0, 0, 0.08),
                        0 0 40px rgba(59, 130, 246, 0.12);
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    transition: transform 0.3s ease, box-shadow 0.3s ease;
                }

                .project-card:hover {
                    transform: translateY(-10px);
                    box-shadow:
                        0 20px 50px rgba(59, 130, 246, 0.3),
                        0 0 80px rgba(59, 130, 246, 0.18),
                        0 0 120px rgba(59, 130, 246, 0.08);
                }

                .project-image {
                    width: 100%;
                    overflow: hidden;
                }

                .project-image img {
                    width: 100%;
                    height: auto;
                    display: block;
                }

                .project-image.gradient-1 {
                    background: radial-gradient(circle at 20% 20%, rgba(255,255,255,0.15), transparent 40%),
                                linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
                }

                .project-image.gradient-2 {
                    background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.12), transparent 45%),
                                linear-gradient(135deg, #1f1135 0%, #5b21b6 100%);
                }

                .project-image.gradient-3 {
                    background: radial-gradient(circle at 25% 25%, rgba(255,255,255,0.14), transparent 40%),
                                linear-gradient(135deg, #0b2f26 0%, #0f766e 100%);
                }

                .project-image.gradient-4 {
                    background: radial-gradient(circle at 35% 35%, rgba(255,255,255,0.13), transparent 45%),
                                linear-gradient(135deg, #2d0b0b 0%, #b91c1c 100%);
                }

                .mock-window {
                    width: 100%;
                    height: 100%;
                    background: rgba(255, 255, 255, 0.06);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 1rem;
                    backdrop-filter: blur(2px);
                    box-shadow: 0 20px 50px rgba(0,0,0,0.25);
                    display: flex;
                    flex-direction: column;
                    padding: 1rem 1.25rem;
                    gap: 0.85rem;
                }

                .mock-header {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                }

                .dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 999px;
                    background: rgba(255,255,255,0.35);
                    box-shadow: 0 0 0 1px rgba(0,0,0,0.08);
                }

                .dot.red { background: #f87171; }
                .dot.yellow { background: #fbbf24; }
                .dot.green { background: #34d399; }

                .mock-title {
                    color: rgba(255,255,255,0.9);
                    font-weight: 700;
                    font-size: 0.95rem;
                    margin-left: 0.35rem;
                    letter-spacing: 0.01em;
                }

                .mock-body {
                    display: flex;
                    flex-direction: column;
                    gap: 0.6rem;
                }

                .bar {
                    height: 12px;
                    border-radius: 999px;
                    background: rgba(255,255,255,0.18);
                    backdrop-filter: blur(2px);
                }

                .bar.thick {
                    height: 16px;
                    background: rgba(255,255,255,0.22);
                }

                .bars-row {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 0.5rem;
                }

                .pill {
                    height: 34px;
                    border-radius: 0.9rem;
                    background: linear-gradient(135deg, rgba(255,255,255,0.18), rgba(255,255,255,0.28));
                    border: 1px solid rgba(255,255,255,0.16);
                    box-shadow: inset 0 1px 0 rgba(255,255,255,0.12);
                }

                .project-content {
                    padding: 2rem;
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                }

                .project-title {
                    font-size: 1.5rem;
                    font-weight: 700;
                    color: #1e3a8a;
                    margin-bottom: 0.75rem;
                }

                .project-description {
                    color: #4b5563;
                    margin-bottom: 1.5rem;
                    flex: 1;
                    line-height: 1.6;
                }

                .project-tags {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 0.5rem;
                    margin-bottom: 1.5rem;
                }

                .tag {
                    background: #eff6ff;
                    color: #1e3a8a;
                    padding: 0.375rem 0.875rem;
                    border-radius: 9999px;
                    font-size: 0.875rem;
                    font-weight: 500;
                }

                .project-link {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.5rem;
                    background: linear-gradient(to right, #1e40af, #4f46e5);
                    color: white;
                    padding: 0.75rem 1.5rem;
                    border-radius: 0.5rem;
                    text-decoration: none;
                    font-weight: 600;
                    transition: transform 0.3s ease, box-shadow 0.3s ease;
                    width: fit-content;
                }

                .project-link:hover {
                    transform: translateX(5px);
                    box-shadow: 0 10px 20px rgba(30, 64, 175, 0.3);
                }

                .carousel-indicators {
                    position: static;
                    display: flex;
                    justify-content: center;
                    gap: 0.75rem;
                    margin-top: 1rem;
                }

                .carousel-dot {
                    width: 0.9rem;
                    height: 0.9rem;
                    border-radius: 50%;
                    background: rgba(0, 0, 0, 0.15);
                    border: 1px solid rgba(255, 255, 255, 0.4);
                    box-shadow: 0 4px 10px rgba(0,0,0,0.15);
                    cursor: pointer;
                    transition: all 0.25s ease;
                }

                .carousel-dot.active {
                    background: linear-gradient(135deg, #1e3a8a, #3b82f6);
                    border-color: rgba(255,255,255,0.85);
                    width: 1.6rem;
                    border-radius: 9999px;
                    box-shadow: 0 6px 16px rgba(0,0,0,0.18);
                }

                .carousel-container:hover .carousel-dot {
                    opacity: 1;
                }

                @media (max-width: 768px) {
                    .carousel-slide {
                        padding: 1rem;
                    }

                    .project-content {
                        padding: 1.5rem;
                    }

                }
                @media (min-width: 769px) {
                    .project-card {
                        flex-direction: row;
                        min-height: 400px;
                    }

                    .project-image {
                        width: 55%;
                        flex-shrink: 0;
                    }

                    .project-image img {
                        height: 100%;
                        object-fit: cover;
                    }

                    .project-content {
                        width: 45%;
                        justify-content: center;
                    }
                }
            </style>

            <div class="carousel-container bg-gradient-to-b from-gray-50 to-white">
                <div class="carousel-wrapper">
                    ${projects.map((project, index) => `
                        <div class="carousel-slide">
                            <div class="project-card">
                                <div class="project-image">
                                    <img src="${project.image}" alt="${project.alt || project.title}" draggable="false">
                                </div>
                                <div class="project-content">
                                    <h3 class="project-title">${project.title}</h3>
                                    <p class="project-description">${project.description}</p>
                                    <div class="project-tags">
                                        ${project.technologies.map(tech => `<span class="tag">${tech}</span>`).join('')}
                                    </div>
                                    ${project.link ? `
                                        <a href="${project.link}" target="_blank" rel="noopener noreferrer" class="project-link">
                                            Ver projeto
                                            <i data-feather="external-link" style="width: 1rem; height: 1rem;"></i>
                                        </a>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>

            </div>

            <div class="carousel-indicators">
                ${projects.map((_, index) => `
                    <button class="carousel-dot ${index === 0 ? 'active' : ''}" data-index="${index}"></button>
                `).join('')}
            </div>
        `;

        feather.replace();

        const wrapper = this.querySelector('.carousel-wrapper');
        const dots = this.querySelectorAll('.carousel-dot');
        const container = this.querySelector('.carousel-container');
        const root = document.documentElement;

        const DRAG_THRESHOLD = 8; // px que o mouse precisa andar para virar arraste
        const AUTOPLAY_MS = 6000;

        // Estado do arraste
        const drag = {
            active: false,        // botão pressionado / dedo na tela
            moved: false,         // passou do DRAG_THRESHOLD
            startX: 0,
            startTranslate: 0,
            suppressClick: false, // bloqueia o clique que vem depois de um arraste
        };
        let isHovered = false;

        const slideOffset = () => -currentIndex * container.clientWidth;

        const updateCarousel = (animate = true) => {
            wrapper.style.transition = animate ? 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)' : 'none';
            wrapper.style.transform = `translateX(${slideOffset()}px)`;
            dots.forEach((dot, index) => {
                dot.classList.toggle('active', index === currentIndex);
            });
        };

        // Autoplay: pausa com o mouse em cima e durante o arraste
        const stopAutoplay = () => {
            if (autoplayInterval) clearInterval(autoplayInterval);
            autoplayInterval = null;
        };

        const startAutoplay = () => {
            stopAutoplay();
            if (isHovered || drag.active) return;
            autoplayInterval = setInterval(nextSlide, AUTOPLAY_MS);
        };

        const nextSlide = () => {
            currentIndex = (currentIndex + 1) % projects.length;
            updateCarousel();
            startAutoplay();
        };

        const prevSlide = () => {
            currentIndex = (currentIndex - 1 + projects.length) % projects.length;
            updateCarousel();
            startAutoplay();
        };

        const goToSlide = (index) => {
            currentIndex = index;
            updateCarousel();
            startAutoplay();
        };

        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                goToSlide(index);
            });
        });

        // Swipe / drag support
        const setDraggingUI = (on) => {
            container.classList.toggle('is-dragging', on);
            root.classList.toggle('carousel-grabbing', on); // lido pelo cursor personalizado
        };

        const dragStart = (clientX) => {
            drag.active = true;
            drag.moved = false;
            drag.startX = clientX;
            drag.startTranslate = slideOffset();
        };

        const dragMove = (clientX) => {
            if (!drag.active) return;
            const delta = clientX - drag.startX;

            if (!drag.moved) {
                if (Math.abs(delta) < DRAG_THRESHOLD) return;
                drag.moved = true;
                stopAutoplay();
                wrapper.style.transition = 'none';
                setDraggingUI(true);
            }

            wrapper.style.transform = `translateX(${drag.startTranslate + delta}px)`;
        };

        const dragEnd = (clientX) => {
            if (!drag.active) return;
            drag.active = false;

            if (!drag.moved) {
                // Foi só um clique: deixa o clique seguir normalmente
                startAutoplay();
                return;
            }

            setDraggingUI(false);

            // O "click" é disparado logo depois do mouseup; bloqueia só esse
            drag.suppressClick = true;
            setTimeout(() => { drag.suppressClick = false; }, 0);

            const delta = clientX - drag.startX;
            const threshold = container.clientWidth * 0.15;

            if (delta < -threshold) {
                nextSlide();
            } else if (delta > threshold) {
                prevSlide();
            } else {
                updateCarousel();
                startAutoplay();
            }
        };

        // Mouse: move/up no window durante o arraste, para não cancelar ao sair do carrossel
        const onWindowMouseMove = (e) => dragMove(e.clientX);
        const onWindowMouseUp = (e) => {
            removeWindowDragListeners();
            dragEnd(e.clientX);
        };
        const onWindowBlur = () => {
            // Ex.: Alt+Tab no meio do arraste -> o mouseup nunca chega
            removeWindowDragListeners();
            if (!drag.active) return;
            drag.active = false;
            if (drag.moved) setDraggingUI(false);
            updateCarousel();
            startAutoplay();
        };
        const removeWindowDragListeners = () => {
            window.removeEventListener('mousemove', onWindowMouseMove);
            window.removeEventListener('mouseup', onWindowMouseUp);
            window.removeEventListener('blur', onWindowBlur);
        };

        container.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            e.preventDefault(); // evita seleção de texto e o arrastar nativo de imagem/link
            dragStart(e.clientX);
            window.addEventListener('mousemove', onWindowMouseMove);
            window.addEventListener('mouseup', onWindowMouseUp);
            window.addEventListener('blur', onWindowBlur);
        });

        // Bloqueia o clique ("Ver projeto", bolinhas) que vem logo após um arraste
        this.addEventListener('click', (e) => {
            if (!drag.suppressClick) return;
            drag.suppressClick = false;
            e.preventDefault();
            e.stopPropagation();
        }, true);

        // Touch events
        container.addEventListener('touchstart', (e) => dragStart(e.touches[0].clientX), { passive: true });
        container.addEventListener('touchmove', (e) => dragMove(e.touches[0].clientX), { passive: true });
        container.addEventListener('touchend', (e) => dragEnd(e.changedTouches[0].clientX));
        container.addEventListener('touchcancel', () => dragEnd(drag.startX));

        // Pausa o autoplay com o mouse em cima. Usa pointerType para ignorar toques
        // (o toque dispararia mouseenter sem mouseleave e travaria o autoplay)
        this.addEventListener('pointerenter', (e) => {
            if (e.pointerType !== 'mouse') return;
            isHovered = true;
            stopAutoplay();
        });
        this.addEventListener('pointerleave', (e) => {
            if (e.pointerType !== 'mouse') return;
            isHovered = false;
            startAutoplay();
        });

        // Resize: reposiciona o slide atual sem animação
        let resizeFrame = null;
        window.addEventListener('resize', () => {
            cancelAnimationFrame(resizeFrame);
            resizeFrame = requestAnimationFrame(() => {
                if (!drag.active) updateCarousel(false);
            });
        });

        startAutoplay();
    }
}

customElements.define('portfolio-carousel', PortfolioCarousel);
