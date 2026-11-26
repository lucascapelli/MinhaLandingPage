// Custom cursor — auto-contido, sem dependências, fora do DOMContentLoaded
//
// Liga só quando um mouse/trackpad de verdade é usado (PointerEvent com
// pointerType === 'mouse'), em vez de adivinhar o tipo de aparelho:
// - celular/tablet só com toque: nunca cria nada e o loop nunca roda;
// - notebook com tela touch / tablet com mouse: liga ao mexer o mouse e
//   desliga (devolvendo o cursor do sistema) assim que a pessoa toca na tela.
// Os eventos de mouse "falsos" que o navegador gera depois de um toque são
// MouseEvents, não PointerEvents do tipo mouse, então são ignorados.
(function() {
    if (!window.PointerEvent) return;

    const root = document.documentElement;

    // Com mix-blend-mode: difference, esta cor fica exatamente #1e3a8a (o azul do site)
    // sobre fundo branco e vira um tom claro sobre fundos azuis/escuros.
    const color = '#e1c575';

    const INTERACTIVE = 'a, button, [role="button"]';
    const FIELD = 'input, textarea, select';
    const DRAG_AREA = '.carousel-container';

    // dot/ring = escala; ringOpacity = opacidade do anel; visible = mostra o cursor
    const STATES = {
        normal:   { dot: 1,   ring: 1,    ringOpacity: 0.6,  visible: true },
        link:     { dot: 0.4, ring: 1.7,  ringOpacity: 0.25, visible: true },
        grab:     { dot: 1,   ring: 1.35, ringOpacity: 0.6,  visible: true },
        grabbing: { dot: 1.6, ring: 0.8,  ringOpacity: 0.9,  visible: true },
        field:    { dot: 1,   ring: 1,    ringOpacity: 0,    visible: false }, // cursor de texto nativo
    };

    const stateFor = (el) => {
        if (!el || !el.closest) return 'normal';
        if (el.closest(FIELD)) return 'field';
        if (el.closest(INTERACTIVE)) return 'link';
        if (el.closest(DRAG_AREA)) return 'grab';
        return 'normal';
    };

    let dot = null, ring = null;  // criados no primeiro uso real do mouse
    let active = false;           // mouse em uso agora (cursor do sistema escondido)
    let inWindow = false;
    let hoverState = 'normal';
    let rafId = null;

    let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0;
    let dotScale = 1, ringScale = 1;
    let dotOpacity = 0, ringOpacity = 0;

    const isMouse = (e) => e.pointerType === 'mouse';

    function setup() {
        dot  = document.createElement('div');
        ring = document.createElement('div');
        const base = 'position:fixed;top:0;left:0;pointer-events:none;opacity:0;border-radius:50%;mix-blend-mode:difference;will-change:transform,opacity;';
        dot.style.cssText  = base + `width:8px;height:8px;background:${color};z-index:10001;`;
        ring.style.cssText = base + `width:36px;height:36px;border:2px solid ${color};z-index:10000;`;
        dot.setAttribute('aria-hidden', 'true');
        ring.setAttribute('aria-hidden', 'true');
        document.body.appendChild(dot);
        document.body.appendChild(ring);

        // Esconde o cursor do sistema só enquanto o mouse está em uso,
        // menos nos campos de formulário
        const style = document.createElement('style');
        style.textContent =
            'html.has-custom-cursor, html.has-custom-cursor *{cursor:none!important}' +
            'html.has-custom-cursor input, html.has-custom-cursor textarea{cursor:text!important}' +
            'html.has-custom-cursor select{cursor:default!important}';
        document.head.appendChild(style);
    }

    function render() {
        dot.style.transform  = `translate(calc(${mouseX}px - 50%), calc(${mouseY}px - 50%)) scale(${dotScale})`;
        dot.style.opacity    = dotOpacity;
        ring.style.transform = `translate(calc(${ringX}px - 50%), calc(${ringY}px - 50%)) scale(${ringScale})`;
        ring.style.opacity   = ringOpacity;
    }

    function activate(e) {
        if (!dot) setup();
        active = true;
        root.classList.add('has-custom-cursor');
        hoverState = stateFor(e.target);
    }

    // Toque ou caneta: some na hora e devolve o cursor do sistema
    function deactivate() {
        if (!active) return;
        active = false;
        root.classList.remove('has-custom-cursor');
        hoverState = 'normal';
        dotOpacity = ringOpacity = 0;
        dotScale = ringScale = 1;
        render();
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
    }

    // A animação só roda enquanto há algo mudando; parada, o loop desliga
    function wake() {
        if (dot && rafId === null) rafId = requestAnimationFrame(tick);
    }

    function lerp(a, b, t) { return a + (b - a) * t; }
    const near = (a, b, eps) => Math.abs(a - b) < eps;

    function tick() {
        rafId = null;
        const s = root.classList.contains('carousel-grabbing') ? STATES.grabbing : STATES[hoverState];
        const show = active && inWindow && s.visible;
        const tDotOpacity  = show ? 1 : 0;
        const tRingOpacity = show ? s.ringOpacity : 0;

        ringX       = lerp(ringX,       mouseX,       0.12);
        ringY       = lerp(ringY,       mouseY,       0.12);
        ringScale   = lerp(ringScale,   s.ring,       0.15);
        ringOpacity = lerp(ringOpacity, tRingOpacity, 0.1);
        dotScale    = lerp(dotScale,    s.dot,        0.15);
        dotOpacity  = lerp(dotOpacity,  tDotOpacity,  0.1);

        const settled =
            near(ringX, mouseX, 0.1) && near(ringY, mouseY, 0.1) &&
            near(ringScale, s.ring, 0.002) && near(dotScale, s.dot, 0.002) &&
            near(ringOpacity, tRingOpacity, 0.004) && near(dotOpacity, tDotOpacity, 0.004);

        if (settled) {
            ringX = mouseX; ringY = mouseY;
            ringScale = s.ring; dotScale = s.dot;
            ringOpacity = tRingOpacity; dotOpacity = tDotOpacity;
        }
        render();
        if (!settled) rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('pointermove', (e) => {
        if (!isMouse(e)) return;
        if (!active) activate(e);
        mouseX = e.clientX;
        mouseY = e.clientY;
        // Estava invisível (primeiro movimento, voltou de um toque ou de fora da janela):
        // o anel nasce no lugar do mouse em vez de "voar" da posição antiga
        if (dotOpacity < 0.05) { ringX = mouseX; ringY = mouseY; }
        inWindow = true;
        wake();
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
        if (isMouse(e)) wake(); else deactivate();
    }, { passive: true });
    window.addEventListener('pointerup', (e) => {
        if (isMouse(e)) wake(); // ex.: fim do arraste do carrossel
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
        if (!isMouse(e) || !active) return;
        hoverState = stateFor(e.target);
        wake();
    });
    document.addEventListener('pointerout', (e) => {
        if (!isMouse(e) || !active) return;
        // Só desliga o hover se o mouse saiu de fato do elemento
        // (não ao passar para um filho, como o ícone dentro de um botão)
        const el = e.target.closest && e.target.closest(`${INTERACTIVE}, ${FIELD}, ${DRAG_AREA}`);
        if (el && !el.contains(e.relatedTarget)) {
            hoverState = stateFor(e.relatedTarget);
            wake();
        }
    });

    // Some quando o mouse sai da janela
    root.addEventListener('mouseleave', () => { inWindow = false; wake(); });
    root.addEventListener('mouseenter', () => { inWindow = true; wake(); });

    // Rolando com a roda do mouse, o conteúdo passa por baixo do cursor parado
    window.addEventListener('scroll', () => {
        if (!active || !inWindow) return;
        hoverState = stateFor(document.elementFromPoint(mouseX, mouseY));
        wake();
    }, { passive: true });
})();

document.addEventListener('DOMContentLoaded', function() {

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                // Close mobile menu if open
                const mobileMenu = document.querySelector('#mobile-menu');
                if (mobileMenu && mobileMenu.classList.contains('open')) {
                    mobileMenu.classList.remove('open');
                }
                
                // Smooth scroll com easing customizado
                const startPosition = window.scrollY;
                const targetPosition = targetElement.offsetTop - 80;
                const distance = targetPosition - startPosition;
                const duration = 1200; // 1.2s para mais suavidade
                let start = null;

                function easeInOutCubic(t) {
                    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
                }

                function animateScroll(timestamp) {
                    if (!start) start = timestamp;
                    const elapsed = timestamp - start;
                    const progress = Math.min(elapsed / duration, 1);
                    const ease = easeInOutCubic(progress);
                    
                    window.scrollTo(0, startPosition + distance * ease);
                    
                    if (progress < 1) {
                        requestAnimationFrame(animateScroll);
                    }
                }

                requestAnimationFrame(animateScroll);
            }
        });
    });

    // Add animation to sections when they come into view
    const sections = document.querySelectorAll('main > section');

    const setupDesktopAnimations = () => {
        // Evita flicker: só marca para animar quem ainda não está visível
        sections.forEach(section => {
            const sectionTop = section.getBoundingClientRect().top;
            if (sectionTop < window.innerHeight - 50) {
                section.classList.add('fade-in');
            } else {
                section.classList.add('will-animate');
            }
        });

        const animateOnScroll = () => {
            sections.forEach(section => {
                if (!section.classList.contains('will-animate')) return;
                const sectionTop = section.getBoundingClientRect().top;
                const windowHeight = window.innerHeight;
                
                if (sectionTop < windowHeight - 50) {
                    section.classList.add('fade-in');
                }
            });
        };

        // Initial check
        animateOnScroll();

        // Check on scroll with debounce para melhor performance
        let scrollTimeout;
        window.addEventListener('scroll', () => {
            if (scrollTimeout) clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(animateOnScroll, 50);
        });
    };

    const setupMobileAnimations = () => {
        sections.forEach(section => {
            const sectionTop = section.getBoundingClientRect().top;
            if (sectionTop < window.innerHeight - 50) {
                section.classList.add('fade-in');
            } else {
                section.classList.add('mobile-will-animate');
            }
        });

        const animateOnScroll = () => {
            sections.forEach(section => {
                if (!section.classList.contains('mobile-will-animate')) return;
                const sectionTop = section.getBoundingClientRect().top;
                const windowHeight = window.innerHeight;
                
                if (sectionTop < windowHeight - 50) {
                    section.classList.add('fade-in');
                }
            });
        };

        animateOnScroll();

        let scrollTimeout;
        window.addEventListener('scroll', () => {
            if (scrollTimeout) clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(animateOnScroll, 50);
        });
    };

    if (window.innerWidth >= 768) {
        setupDesktopAnimations();
    } else {
        setupMobileAnimations();
    }
    
    // Contact form toggle
    const contactCta = document.getElementById('contact-cta');
    const contactFormContainer = document.getElementById('contact-form-container');
    const closeFormBtn = document.getElementById('close-form');
    const faleComigoBtnAttempt = contactCta.querySelector('button');

    const PANEL_TRANSITION_MS = 500;

    // Listener para o botão "Fale comigo"
    if (faleComigoBtnAttempt) {
        faleComigoBtnAttempt.addEventListener('click', (e) => {
            e.stopPropagation();
            contactCta.classList.remove('active');
            setTimeout(() => {
                contactFormContainer.classList.add('active');
                contactFormContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, PANEL_TRANSITION_MS);
        });
    }

    closeFormBtn.addEventListener('click', () => {
        contactFormContainer.classList.remove('active');
        setTimeout(() => {
            contactCta.classList.add('active');
        }, PANEL_TRANSITION_MS);
    });

    // Enviar formulário via WhatsApp
    const contactForm = document.querySelector('#contact-form-container form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = contactForm.querySelector('#name')?.value.trim() || 'Visitante';
            const email = contactForm.querySelector('#email')?.value.trim() || 'Não informado';
            const subject = contactForm.querySelector('#subject')?.value.trim() || 'Sem assunto';
            const message = contactForm.querySelector('#message')?.value.trim() || '';

            const phone = '5511949438693';
            const text = `Olá, sou ${name}. Assunto: ${subject}. Email: ${email}. Mensagem: ${message}`;
            const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

            window.open(url, '_blank');
        });
    }
});