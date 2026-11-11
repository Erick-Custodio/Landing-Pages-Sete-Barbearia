document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Header: fundo ao rolar ---------- */
    const header = document.querySelector('.header');
    const progress = document.querySelector('.scroll-progress');
    let ticking = false;
    const onScroll = () => {
        header.classList.toggle('scrolled', window.scrollY > 40);
        if (progress) {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
        }
        ticking = false;
    };
    onScroll();
    window.addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });

    /* ---------- Menu hambúrguer ---------- */
    const menuToggle = document.querySelector('.menu-toggle');
    const menu = document.querySelector('.menu');

    const setMenu = (open) => {
        menu.classList.toggle('active', open);
        menuToggle.classList.toggle('active', open);
        header.classList.toggle('menu-open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    };

    if (menuToggle && menu) {
        menuToggle.addEventListener('click', () => setMenu(!menu.classList.contains('active')));
        menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
        document.addEventListener('click', e => {
            if (menu.classList.contains('active') && !header.contains(e.target)) setMenu(false);
        });
    }

    /* ---------- Link ativo no menu conforme a seção ---------- */
    const navLinks = [...document.querySelectorAll('.menu a[href^="#"]')];
    const sections = navLinks
        .map(link => document.querySelector(link.getAttribute('href')))
        .filter(Boolean);

    const sectionObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            navLinks.forEach(link =>
                link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => sectionObserver.observe(s));

    /* ---------- Animações de entrada ---------- */
    const reveals = document.querySelectorAll('.reveal');
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        reveals.forEach(el => el.classList.add('visible'));
    } else {
        const revealObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                el.classList.add('visible');
                // ao terminar, libera as transições de hover sem atraso
                el.addEventListener('transitionend', () => el.classList.add('done'), { once: true });
                obs.unobserve(el);
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

        reveals.forEach(el => {
            // atraso em cascata para itens irmãos (cards, passos, FAQ, colunas)
            const siblings = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
            const index = siblings.indexOf(el);
            if (siblings.length > 1) el.style.setProperty('--delay', `${index * 120}ms`);
            revealObserver.observe(el);
        });
    }

    /* ---------- Carrossel de produtos ---------- */
    const carousel = document.querySelector('.carousel');
    if (carousel) {
        const track = carousel.querySelector('.carousel-track');
        const slides = carousel.querySelectorAll('.carousel-img');
        const dotsBox = carousel.querySelector('.carousel-dots');
        const prev = carousel.querySelector('.prev');
        const next = carousel.querySelector('.next');
        const total = slides.length;
        const intervalTime = 5000;
        let current = 0;
        let timer = null;

        const dots = [...slides].map((_, i) => {
            const dot = document.createElement('button');
            dot.className = 'dot';
            dot.type = 'button';
            dot.setAttribute('aria-label', `Imagem ${i + 1} de ${total}`);
            dot.addEventListener('click', () => { goTo(i); restart(); });
            dotsBox.appendChild(dot);
            return dot;
        });

        function goTo(index) {
            current = (index + total) % total;
            track.style.transform = `translateX(-${current * 100}%)`;
            dots.forEach((d, i) => {
                d.classList.toggle('active', i === current);
                d.setAttribute('aria-current', i === current ? 'true' : 'false');
            });
            // carrega a próxima imagem antecipadamente
            const upcoming = slides[(current + 1) % total];
            if (upcoming) upcoming.loading = 'eager';
        }

        const start = () => { if (!prefersReducedMotion) timer = setInterval(() => goTo(current + 1), intervalTime); };
        const stop = () => clearInterval(timer);
        const restart = () => { stop(); start(); };

        prev.addEventListener('click', () => { goTo(current - 1); restart(); });
        next.addEventListener('click', () => { goTo(current + 1); restart(); });

        carousel.addEventListener('mouseenter', stop);
        carousel.addEventListener('mouseleave', start);
        carousel.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft') { goTo(current - 1); restart(); }
            if (e.key === 'ArrowRight') { goTo(current + 1); restart(); }
        });

        // Swipe no celular
        let startX = 0, startY = 0, swiping = false;
        const viewport = carousel.querySelector('.carousel-viewport');
        viewport.addEventListener('touchstart', e => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            swiping = true;
            stop();
        }, { passive: true });
        viewport.addEventListener('touchend', e => {
            if (!swiping) return;
            swiping = false;
            const dx = e.changedTouches[0].clientX - startX;
            const dy = e.changedTouches[0].clientY - startY;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) goTo(current + (dx < 0 ? 1 : -1));
            start();
        });

        // Pausa o autoplay quando a aba não está visível
        document.addEventListener('visibilitychange', () => document.hidden ? stop() : restart());

        goTo(0);
        start();
    }

    /* ---------- Vídeo de transformações ---------- */
    const video = document.getElementById('videoTransformacoes');
    const linkTransformacoes = document.getElementById('link-transformacoes');
    if (video) {
        video.volume = 0.4;
        let userPaused = false;

        // Se a pessoa pausar manualmente, não forçamos o play novamente
        video.addEventListener('pause', () => { if (video.dataset.autoPause !== '1') userPaused = true; video.dataset.autoPause = ''; });
        video.addEventListener('play', () => { userPaused = false; });

        if (!prefersReducedMotion) {
            const videoObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting && video.paused && !userPaused) {
                        video.play().catch(() => { /* autoplay bloqueado: usuário pode dar play nos controles */ });
                    } else if (!entry.isIntersecting && !video.paused) {
                        video.dataset.autoPause = '1';
                        video.pause();
                    }
                });
            }, { threshold: 0.5 });
            videoObserver.observe(video);
        }

        // Clicar em "Transformações" no menu reinicia o vídeo
        if (linkTransformacoes) {
            linkTransformacoes.addEventListener('click', () => {
                userPaused = false;
                video.currentTime = 0;
            });
        }
    }

    /* ---------- Formulário de contato (e-mail via FormSubmit) ---------- */
    const form = document.getElementById('form-contato');
    if (form) {
        const status = form.querySelector('.form-status');
        const submitBtn = form.querySelector('button[type="submit"]');
        const btnLabel = submitBtn.querySelector('.btn-label');
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        const setError = (input, msg) => {
            const field = input.closest('.field');
            let el = field.querySelector('.error-msg');
            if (msg) {
                field.classList.add('invalid');
                input.setAttribute('aria-invalid', 'true');
                if (!el) {
                    el = document.createElement('span');
                    el.className = 'error-msg';
                    el.id = input.id + '-erro';
                    input.setAttribute('aria-describedby', el.id);
                    field.appendChild(el);
                }
                el.textContent = msg;
            } else {
                field.classList.remove('invalid');
                input.removeAttribute('aria-invalid');
                if (el) el.remove();
            }
        };

        const validate = () => {
            const nome = form.elements['Nome'];
            const email = form.elements['email'];
            const msg = form.elements['Mensagem'];
            let firstInvalid = null;

            const check = (input, ok, text) => {
                setError(input, ok ? '' : text);
                if (!ok && !firstInvalid) firstInvalid = input;
            };

            check(nome, nome.value.trim().length >= 2, 'Informe seu nome.');
            check(email, emailRegex.test(email.value.trim()), 'Informe um e-mail válido.');
            check(msg, msg.value.trim().length >= 5, 'Escreva sua mensagem.');

            if (firstInvalid) firstInvalid.focus();
            return !firstInvalid;
        };

        // Limpa o erro enquanto a pessoa corrige
        form.querySelectorAll('input, textarea').forEach(input =>
            input.addEventListener('input', () => {
                if (input.closest('.field')?.classList.contains('invalid')) setError(input, '');
            }));

        // Máscara simples de telefone: (19) 9 7141-2017
        const tel = form.elements['Telefone'];
        tel.addEventListener('input', () => {
            const d = tel.value.replace(/\D/g, '').slice(0, 11);
            let out = d;
            if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
            if (d.length > 3 && d.length === 11) out = `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
            else if (d.length > 6) out = `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
            tel.value = out;
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            status.className = 'form-status';
            status.textContent = '';
            if (!validate()) return;

            // Bots costumam preencher o campo oculto
            if (form.elements['_honey'].value) return;

            submitBtn.disabled = true;
            btnLabel.textContent = 'Enviando...';

            const data = Object.fromEntries(new FormData(form).entries());
            data._replyto = data.email;

            try {
                const res = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify(data)
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok || json.success === 'false' || json.success === false) throw new Error(json.message || 'Falha no envio');

                form.reset();
                status.classList.add('ok');
                status.textContent = 'Mensagem enviada com sucesso! Em breve entraremos em contato.';
            } catch (err) {
                console.warn('Erro ao enviar formulário:', err);
                status.classList.add('erro');
                status.innerHTML = 'Não foi possível enviar agora. Tente novamente ou fale direto pelo ' +
                    '<a href="https://wa.me/5519971412017" target="_blank" rel="noopener noreferrer">WhatsApp</a>.';
            } finally {
                submitBtn.disabled = false;
                btnLabel.textContent = 'Enviar mensagem';
            }
        });
    }

    /* ---------- Depoimentos (slider) ---------- */
    const tTrack = document.querySelector('.t-track');
    if (tTrack) {
        const prevBtn = document.querySelector('.t-prev');
        const nextBtn = document.querySelector('.t-next');
        const bar = document.querySelector('.t-progress span');

        const step = () => {
            const card = tTrack.querySelector('.testimonial');
            const gap = parseFloat(getComputedStyle(tTrack).columnGap) || 0;
            return card ? card.offsetWidth + gap : tTrack.clientWidth;
        };

        const update = () => {
            const max = tTrack.scrollWidth - tTrack.clientWidth;
            const ratio = tTrack.clientWidth / tTrack.scrollWidth;
            const pos = max > 0 ? tTrack.scrollLeft / max : 0;
            bar.style.width = `${Math.max(ratio * 100, 10)}%`;
            bar.style.transform = `translateX(${pos * (100 / Math.max(ratio, 0.1) - 100)}%)`;
            prevBtn.disabled = tTrack.scrollLeft <= 2;
            nextBtn.disabled = tTrack.scrollLeft >= max - 2;
        };

        prevBtn.addEventListener('click', () => tTrack.scrollBy({ left: -step(), behavior: 'smooth' }));
        nextBtn.addEventListener('click', () => tTrack.scrollBy({ left: step(), behavior: 'smooth' }));
        tTrack.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); tTrack.scrollBy({ left: step(), behavior: 'smooth' }); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); tTrack.scrollBy({ left: -step(), behavior: 'smooth' }); }
        });
        tTrack.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
        window.addEventListener('resize', update);
        update();
    }

    /* ---------- Lightbox (ampliar foto do depoimento) ---------- */
    const lightbox = document.getElementById('lightbox');
    if (lightbox && typeof lightbox.showModal === 'function') {
        const lbImg = lightbox.querySelector('img');
        document.querySelectorAll('.t-photo').forEach(btn => {
            btn.addEventListener('click', () => {
                const img = btn.querySelector('img');
                lbImg.src = img.src;
                lbImg.alt = img.alt;
                lightbox.showModal();
            });
        });
        lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
        // fecha ao clicar fora da imagem
        lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });
    }

    /* ---------- FAQ (acordeão) ---------- */
    const questions = document.querySelectorAll('.faq-question');
    questions.forEach(question => {
        question.addEventListener('click', () => {
            const isOpen = question.classList.contains('active');

            questions.forEach(q => {
                q.classList.remove('active');
                q.setAttribute('aria-expanded', 'false');
                q.nextElementSibling.style.maxHeight = null;
            });

            if (!isOpen) {
                const answer = question.nextElementSibling;
                question.classList.add('active');
                question.setAttribute('aria-expanded', 'true');
                answer.style.maxHeight = answer.scrollHeight + 'px';
            }
        });
    });
});
