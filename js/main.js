(function () {
    'use strict';

    const EMAIL = 'mohelmy.eng@gmail.com';
    const RESUME_PATH = 'assets/Mohamed_Helmy_Resume.pdf';

    /* ─── Toast Notification ─────────────────────────────────────────── */
    function showToast(message) {
        const region = document.getElementById('toast-region');
        if (!region) return;

        region.innerHTML = '';
        const toast = document.createElement('div');
        toast.className = 'toast';

        const dot = document.createElement('span');
        dot.className = 'toast-dot';
        dot.setAttribute('aria-hidden', 'true');

        const text = document.createElement('span');
        text.textContent = message;

        toast.appendChild(dot);
        toast.appendChild(text);
        region.appendChild(toast);

        requestAnimationFrame(() => toast.classList.add('is-visible'));
        setTimeout(() => {
            toast.classList.remove('is-visible');
            setTimeout(() => toast.remove(), 220);
        }, 2400);
    }

    /* ─── Theme Toggle (Default: Dark) ───────────────────────────────── */
    function initTheme() {
        const toggleBtn = document.getElementById('theme-toggle');
        if (!toggleBtn) return;

        function syncUI() {
            const isLight = document.documentElement.classList.contains('light');
            toggleBtn.setAttribute('aria-pressed', String(isLight));
            toggleBtn.setAttribute(
                'aria-label',
                isLight ? 'Switch to dark theme' : 'Switch to light theme'
            );
        }

        function toggleTheme() {
            const isLight = document.documentElement.classList.toggle('light');
            try {
                localStorage.setItem('theme', isLight ? 'light' : 'dark');
            } catch (e) {}
            syncUI();
            return isLight;
        }

        toggleBtn.addEventListener('click', toggleTheme);
        syncUI();

        window.__togglePortfolioTheme = () => {
            const isLight = toggleTheme();
            showToast(isLight ? 'Switched to light mode' : 'Switched to dark mode');
        };
    }

    /* ─── Clipboard Copy (Email & Maven Coordinate) ──────────────────── */
    async function copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
    }

    function initCopyButtons() {
        const buttons = document.querySelectorAll('[data-copy-email], [data-copy-text]');
        buttons.forEach((btn) => {
            btn.addEventListener('click', async () => {
                const value = btn.getAttribute('data-copy-email') || btn.getAttribute('data-copy-text') || EMAIL;
                const label = btn.querySelector('[data-copy-label]');
                const originalText = label ? label.textContent : '';

                try {
                    await copyToClipboard(value);
                    if (label) {
                        label.textContent = 'Copied ✓';
                        setTimeout(() => {
                            label.textContent = originalText;
                        }, 2000);
                    }
                    showToast(`Copied ${value}`);
                } catch (err) {
                    showToast(value);
                }
            });
        });
    }

    /* ─── Mobile Drawer ──────────────────────────────────────────────── */
    function initMobileMenu() {
        const btn = document.getElementById('hamburger-btn');
        const menu = document.getElementById('mobile-menu');
        if (!btn || !menu) return;

        function setOpen(open) {
            menu.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', String(open));
            btn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        }

        btn.addEventListener('click', () => {
            setOpen(!menu.classList.contains('open'));
        });

        menu.querySelectorAll('a, button').forEach((item) => {
            item.addEventListener('click', () => setOpen(false));
        });

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && menu.classList.contains('open')) {
                setOpen(false);
                btn.focus();
            }
        });
    }

    /* ─── More Projects Filter Tabs ──────────────────────────────────── */
    function initProjectFilters() {
        const tabs = document.querySelectorAll('#project-filters .filter-tab');
        const rows = document.querySelectorAll('#project-grid .archive-row');
        if (!tabs.length || !rows.length) return;

        tabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                const filter = tab.getAttribute('data-filter') || 'all';

                tabs.forEach((t) => {
                    const active = t === tab;
                    t.classList.toggle('is-active', active);
                    t.setAttribute('aria-pressed', String(active));
                });

                rows.forEach((row) => {
                    const show = filter === 'all' || row.getAttribute('data-category') === filter;
                    row.classList.toggle('is-hidden', !show);
                });
            });
        });
    }

    /* ─── Active Nav Scroll-Spy & Subtle Reveal ──────────────────────── */
    function initObservers() {
        const revealItems = document.querySelectorAll('.reveal-item');
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reducedMotion || !('IntersectionObserver' in window)) {
            revealItems.forEach((el) => el.classList.add('visible'));
        } else {
            const revealObserver = new IntersectionObserver(
                (entries, obs) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('visible');
                            obs.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.08 }
            );
            revealItems.forEach((el) => revealObserver.observe(el));
        }

        const sections = document.querySelectorAll('main section[id]');
        const navLinks = document.querySelectorAll('.desktop-nav a[href^="#"]');
        if (!sections.length || !navLinks.length || !('IntersectionObserver' in window)) return;

        const navObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = '#' + entry.target.id;
                    navLinks.forEach((link) => {
                        link.classList.toggle('nav-active', link.getAttribute('href') === id);
                    });
                });
            },
            { rootMargin: '-35% 0px -55% 0px' }
        );
        sections.forEach((section) => navObserver.observe(section));
    }

    /* ─── Command Palette (⌘K / Ctrl+K) ──────────────────────────────── */
    function initCommandPalette() {
        const modal = document.getElementById('cmdk-modal');
        const input = document.getElementById('cmdk-input');
        const list = document.getElementById('cmdk-list');
        const triggers = document.querySelectorAll('[data-open-cmdk]');
        if (!modal || !input || !list) return;

        let lastFocused = null;
        let selectedIndex = 0;
        let filteredCommands = [];

        const jumpTo = (selector) => {
            const target = document.querySelector(selector);
            if (target) target.scrollIntoView({ behavior: 'smooth' });
        };

        const openUrl = (url) => {
            window.open(url, '_blank', 'noopener,noreferrer');
        };

        const commands = [
            { group: 'Actions', label: 'Copy Email (mohelmy.eng@gmail.com)', hint: 'Action', keywords: 'email mail contact copy', run: async () => {
                try {
                    await copyToClipboard(EMAIL);
                    showToast(`Copied ${EMAIL}`);
                } catch (e) {
                    showToast(EMAIL);
                }
            }},
            { group: 'Actions', label: 'Download CV (PDF)', hint: 'PDF', keywords: 'cv resume pdf download', run: () => {
                const a = document.createElement('a');
                a.href = RESUME_PATH;
                a.download = 'Mohamed_Helmy_Resume.pdf';
                document.body.appendChild(a);
                a.click();
                a.remove();
            }},
            { group: 'Actions', label: 'Toggle Light / Dark Theme', hint: 'Theme', keywords: 'theme light dark mode appearance', run: () => {
                if (window.__togglePortfolioTheme) window.__togglePortfolioTheme();
            }},
            { group: 'Navigate', label: 'Top / Intro', hint: '#hero', keywords: 'top hero home intro', run: () => jumpTo('#hero') },
            { group: 'Navigate', label: 'Work & Experience', hint: '#work', keywords: 'work experience areeb nti freelance', run: () => jumpTo('#work') },
            { group: 'Navigate', label: 'Selected Projects', hint: '#projects', keywords: 'projects hijri safar pos dream expense', run: () => jumpTo('#projects') },
            { group: 'Navigate', label: 'More Projects', hint: '#archive', keywords: 'archive filter repos open source', run: () => jumpTo('#archive') },
            { group: 'Navigate', label: 'Stack', hint: '#stack', keywords: 'stack skills kotlin compose kmp ktor tink', run: () => jumpTo('#stack') },
            { group: 'Navigate', label: 'Background & Education', hint: '#about', keywords: 'about background education benha certifications', run: () => jumpTo('#about') },
            { group: 'Navigate', label: 'Contact', hint: '#contact', keywords: 'contact hello email', run: () => jumpTo('#contact') },
            { group: 'Links', label: 'GitHub Profile', hint: '↗', keywords: 'github repos code helmy2', run: () => openUrl('https://github.com/Helmy2') },
            { group: 'Links', label: 'LinkedIn Profile', hint: '↗', keywords: 'linkedin profile network', run: () => openUrl('https://www.linkedin.com/in/mo-helmy') },
            { group: 'Links', label: 'Cadaa on Google Play', hint: '↗', keywords: 'cadaa google play areeb app', run: () => openUrl('https://play.google.com/store/apps/details?id=com.areeb.cadaa&hl=en') },
            { group: 'Links', label: 'hijri-date-picker on Maven Central', hint: '↗', keywords: 'hijri maven central library kmp', run: () => openUrl('https://central.sonatype.com/artifact/io.github.helmy2/hijri-date-picker') },
        ];

        function renderList(query) {
            const q = (query || '').trim().toLowerCase();
            filteredCommands = q
                ? commands.filter((cmd) =>
                    cmd.label.toLowerCase().includes(q) ||
                    cmd.group.toLowerCase().includes(q) ||
                    cmd.keywords.toLowerCase().includes(q)
                )
                : commands.slice();

            if (selectedIndex >= filteredCommands.length) {
                selectedIndex = 0;
            }

            list.innerHTML = '';
            if (!filteredCommands.length) {
                const empty = document.createElement('p');
                empty.className = 'px-3 py-6 text-center text-sm text-ink-subtle';
                empty.textContent = 'No matching commands.';
                list.appendChild(empty);
                return;
            }

            let lastGroup = '';
            filteredCommands.forEach((cmd, index) => {
                if (cmd.group !== lastGroup) {
                    lastGroup = cmd.group;
                    const heading = document.createElement('div');
                    heading.className = 'cmdk-group-label';
                    heading.textContent = cmd.group;
                    list.appendChild(heading);
                }

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'cmdk-item' + (index === selectedIndex ? ' is-selected' : '');
                btn.setAttribute('role', 'option');
                btn.setAttribute('aria-selected', String(index === selectedIndex));

                const labelSpan = document.createElement('span');
                labelSpan.textContent = cmd.label;

                const hintSpan = document.createElement('span');
                hintSpan.className = 'font-mono text-[11px] text-ink-subtle flex-shrink-0';
                hintSpan.textContent = cmd.hint;

                btn.appendChild(labelSpan);
                btn.appendChild(hintSpan);

                btn.addEventListener('mouseenter', () => {
                    selectedIndex = index;
                    updateSelection();
                });

                btn.addEventListener('click', () => {
                    closeModal();
                    cmd.run();
                });

                list.appendChild(btn);
            });
        }

        function updateSelection() {
            const items = list.querySelectorAll('.cmdk-item');
            items.forEach((item, idx) => {
                const active = idx === selectedIndex;
                item.classList.toggle('is-selected', active);
                item.setAttribute('aria-selected', String(active));
                if (active) item.scrollIntoView({ block: 'nearest' });
            });
        }

        function openModal() {
            if (!modal.classList.contains('hidden')) return;
            lastFocused = document.activeElement;
            modal.classList.remove('hidden');
            input.value = '';
            selectedIndex = 0;
            renderList('');
            requestAnimationFrame(() => input.focus());
        }

        function closeModal() {
            if (modal.classList.contains('hidden')) return;
            modal.classList.add('hidden');
            if (lastFocused && typeof lastFocused.focus === 'function') {
                lastFocused.focus();
            }
        }

        triggers.forEach((el) => el.addEventListener('click', openModal));

        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        input.addEventListener('input', () => {
            selectedIndex = 0;
            renderList(input.value);
        });

        window.addEventListener('keydown', (e) => {
            const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
            if (isCmdK) {
                e.preventDefault();
                if (modal.classList.contains('hidden')) {
                    openModal();
                } else {
                    closeModal();
                }
                return;
            }

            if (modal.classList.contains('hidden')) return;

            if (e.key === 'Escape') {
                e.preventDefault();
                closeModal();
            } else if (e.key === 'ArrowDown' && filteredCommands.length) {
                e.preventDefault();
                selectedIndex = (selectedIndex + 1) % filteredCommands.length;
                updateSelection();
            } else if (e.key === 'ArrowUp' && filteredCommands.length) {
                e.preventDefault();
                selectedIndex = (selectedIndex - 1 + filteredCommands.length) % filteredCommands.length;
                updateSelection();
            } else if (e.key === 'Enter' && filteredCommands[selectedIndex]) {
                e.preventDefault();
                const cmd = filteredCommands[selectedIndex];
                closeModal();
                cmd.run();
            }
        });
    }

    /* ─── Boot ───────────────────────────────────────────────────────── */
    document.addEventListener('DOMContentLoaded', () => {
        initTheme();
        initCopyButtons();
        initMobileMenu();
        initProjectFilters();
        initObservers();
        initCommandPalette();
    });
})();
