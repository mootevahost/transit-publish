"use strict";

(() => {
    /* =====================================================
       01. ELEMENTS
    ===================================================== */

    const experience = document.getElementById("experience");
    const startButton = document.getElementById("start-button");
    const mainScreen = document.getElementById("main-screen");
    const audio = document.getElementById("intro-audio");
    const musicToggle = document.getElementById("seman-music-toggle");
    const shareButton = document.getElementById("share-page-button");
    const workingHoursToggle = document.getElementById("working-hours-toggle");
    const workingHoursPanel = document.getElementById("working-hours");

    if (!experience || !startButton || !mainScreen) {
        console.error("AL-SEMMAN: Required page elements are missing.");
        return;
    }

    /* =====================================================
       02. TIMING
    ===================================================== */

    const TIMING = {
        gateExpansion: 1660,
        logoFormation: 5900,
        logoHold: 450,
        campaignHold: 2000
    };

    let experienceStarted = false;
    let experienceFinished = false;

    const wait = (milliseconds) =>
        new Promise((resolve) => window.setTimeout(resolve, milliseconds));

    /* =====================================================
       03. AUDIO
    ===================================================== */

    function startIntroAudio() {
        if (!audio) return Promise.resolve(false);

        try {
            audio.pause();
            audio.currentTime = 0;
            return Promise.resolve(audio.play()).then(() => true, () => false);
        } catch {
            return Promise.resolve(false);
        }
    }

    function waitForAudioEnd() {
        if (!audio || audio.ended || audio.paused) {
            return Promise.resolve();
        }

        return new Promise((resolve) => {
            const finish = () => {
                audio.removeEventListener("ended", finish);
                audio.removeEventListener("error", finish);
                audio.removeEventListener("pause", finish);
                resolve();
            };

            audio.addEventListener("ended", finish, { once: true });
            audio.addEventListener("error", finish, { once: true });
            audio.addEventListener("pause", finish, { once: true });

            if (audio.ended || audio.paused) finish();
        });
    }

    const MELODY_LEVEL = 0.5;
    const MELODY_FADE_MS = 1100;
    let melodyContext, melodyGain, melodyFrame = 0;
    let melodyShouldFade = false;

    function unlockMelodyContext() {
        try {
            const Context = window.AudioContext || window.webkitAudioContext;
            if (Context && !melodyContext) melodyContext = new Context();
            if (melodyContext?.state === "suspended") melodyContext.resume().catch(() => {});
        } catch {}
    }

    function configureMelodyVolume() {
        try {
            if (melodyContext?.state === "running") {
                const gain = melodyContext.createGain();
                gain.gain.value = 0;
                gain.connect(melodyContext.destination);
                melodyContext.createMediaElementSource(audio).connect(gain);
                melodyGain = gain;
            }
        } catch {}
    }

    function setMelodyLevel(value, milliseconds = 0) {
        cancelAnimationFrame(melodyFrame);
        if (melodyGain) {
            const now = melodyContext.currentTime;
            const gain = melodyGain.gain;
            const current = gain.value;
            gain.cancelScheduledValues(now);
            gain.setValueAtTime(milliseconds ? current : value, now);
            if (milliseconds) gain.linearRampToValueAtTime(value, now + milliseconds / 1000);
        } else if (milliseconds) {
            const from = audio.volume, start = performance.now();
            const frame = now => {
                const mix = Math.max(0, Math.min(1, (now - start) / milliseconds));
                audio.volume = from + (value - from) * mix;
                if (mix < 1) melodyFrame = requestAnimationFrame(frame);
            };
            melodyFrame = requestAnimationFrame(frame);
        } else {
            audio.volume = value;
        }
    }

    function updateMusicToggle() {
        if (!experienceFinished || !musicToggle || !audio) return;
        musicToggle.setAttribute("aria-pressed", String(!audio.paused));
    }

    function playBackgroundMusic() {
        melodyShouldFade = true;
        setMelodyLevel(0);
        try {
            Promise.resolve(audio.play()).catch(() => {
                melodyShouldFade = false;
                updateMusicToggle();
            });
        } catch {
            melodyShouldFade = false;
            updateMusicToggle();
        }
    }

    /* =====================================================
       04. INTRO SEQUENCE
    ===================================================== */

    async function startExperience() {
        if (experienceStarted || experienceFinished) return;

        experienceStarted = true;
        unlockMelodyContext();
        startButton.disabled = true;
        startButton.setAttribute("aria-pressed", "true");

        // First: expand the illuminated circle to cover the entire screen.
        experience.classList.add("gate-expanding");

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        await wait(prefersReducedMotion ? 40 : TIMING.gateExpansion);

        // Reveal the logo scene only after the circle transition completes.
        experience.classList.remove("gate-expanding");
        experience.classList.add("intro-started", "logo-building");

        // Audio begins with the logo formation, never on the initial button press.
        const audioStarted = startIntroAudio();

        // Let the complete logo lockup settle before the campaign scene.
        await wait(TIMING.logoFormation);
        await wait(TIMING.logoHold);

        experience.classList.add("campaign-active");

        // Keep the campaign transition on the music tail instead of cutting
        // the soundtrack while the final Arabic line is still appearing.
        if (await Promise.race([audioStarted, wait(2000).then(() => false)])) {
            await Promise.race([waitForAudioEnd(), wait(6000)]);
        }

        await wait(TIMING.campaignHold);
        finishExperience();
    }

    function finishExperience() {
        if (experienceFinished) return;

        experienceFinished = true;
        experience.classList.add("is-finished");
        experience.setAttribute("aria-hidden", "true");
        mainScreen.setAttribute("aria-hidden", "false");

        // Keep #experience in the DOM for the CSS adjacent-sibling selector.
        if (audio) {
            audio.pause();
            // Keep the same player used by PRESS and change tracks only
            // when the intro is over so the two tracks never overlap.
            audio.src = "./seman-background.mp3";
            audio.loop = true;
            configureMelodyVolume();
            if (musicToggle) musicToggle.hidden = false;
            playBackgroundMusic();
        }
    }

    /* =====================================================
       05. SHARE TRANSIT PAGE
    ===================================================== */

    async function sharePage() {
        const shareData = {
            title: document.title,
            text: "مراكز السمان للعلاج الطبيعي وتنظيم الوزن",
            url: window.location.href
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
                return;
            }

            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(shareData.url);

                shareButton.setAttribute("aria-label", "تم نسخ رابط الصفحة");

                window.setTimeout(() => {
                    shareButton.setAttribute(
                        "aria-label",
                        "مشاركة صفحة الترانزيت"
                    );
                }, 1800);

                return;
            }

            window.prompt("انسخ رابط صفحة الترانزيت:", shareData.url);

        } catch (error) {
            if (error && error.name !== "AbortError") {
                console.error("Page sharing failed:", error);
            }
        }
    }

    /* =====================================================
       06. EVENTS & INITIAL STATE
    ===================================================== */

    // Pointer events cover touch interaction reliably; click remains for keyboard/accessibility.
    startButton.addEventListener("pointerup", (event) => {
        if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
        startExperience();
    });

    startButton.addEventListener("click", startExperience);

    if (musicToggle && audio) {
        audio.addEventListener("playing", () => {
            if (!experienceFinished) return;
            if (melodyShouldFade) {
                melodyShouldFade = false;
                setMelodyLevel(MELODY_LEVEL, MELODY_FADE_MS);
            }
            updateMusicToggle();
        });
        audio.addEventListener("pause", updateMusicToggle);
        audio.addEventListener("error", updateMusicToggle);
        musicToggle.addEventListener("click", () => {
            if (audio.paused) {
                unlockMelodyContext();
                playBackgroundMusic();
            } else {
                melodyShouldFade = false;
                setMelodyLevel(0);
                audio.pause();
            }
        });
    }

    if (workingHoursToggle && workingHoursPanel) {
        workingHoursToggle.addEventListener("click", () => {
            const isExpanded = workingHoursToggle.getAttribute("aria-expanded") === "true";
            workingHoursToggle.setAttribute("aria-expanded", String(!isExpanded));
            workingHoursToggle.setAttribute(
                "aria-label",
                isExpanded ? "عرض مواعيد العمل" : "إخفاء مواعيد العمل"
            );

            if (isExpanded) {
                workingHoursPanel.hidden = true;
                workingHoursPanel.classList.remove("hours-expanded");
            } else {
                workingHoursPanel.hidden = false;
                // Restart the entrance animation whenever the panel opens.
                void workingHoursPanel.offsetWidth;
                workingHoursPanel.classList.add("hours-expanded");
            }
        });
    }

    if (shareButton) {
        shareButton.addEventListener("click", sharePage);
    }

    experience.classList.remove(
        "gate-expanding",
        "intro-started",
        "logo-building",
        "campaign-active",
        "is-finished"
    );

    experience.removeAttribute("aria-hidden");
    mainScreen.setAttribute("aria-hidden", "true");

    startButton.disabled = false;
    startButton.setAttribute("aria-pressed", "false");

    if (audio) {
        try { audio.pause(); audio.currentTime = 0; } catch {}
    }
    startButton.dataset.gateReady = 'true';
    if (startButton.dataset.entryRequested === 'true') startExperience();
})();