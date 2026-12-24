document.querySelectorAll('.nihss-card-deck').forEach(deck => {
    const cards = [...deck.querySelectorAll('.nihss-card-phrases > p')];
    const previousButton = deck.querySelector('[data-card-direction="previous"]');
    const nextButton = deck.querySelector('[data-card-direction="next"]');
    const status = deck.querySelector('.nihss-card-deck-status');

    if (!cards.length || !previousButton || !nextButton || !status) return;

    const originalDeckLabel = deck.getAttribute('aria-label') || '';
    const cardType = originalDeckLabel.match(/\b(phrase|word)/i)?.[1]?.toLowerCase() || 'card';
    const isSpanishWordDeck = cardType === 'word' && originalDeckLabel.toLowerCase().includes('spanish');
    const cardTypeLabel = `${cardType[0].toUpperCase()}${cardType.slice(1)}s`;
    const allCards = document.createElement('section');
    allCards.className = 'nihss-card-all';

    const allCardsHeading = document.createElement('h2');
    allCardsHeading.className = 'nihss-card-section-heading';
    allCardsHeading.id = 'nihss-card-all-heading';
    allCardsHeading.textContent = `All ${cardTypeLabel}`;
    allCards.setAttribute('aria-labelledby', allCardsHeading.id);

    const allCardsList = document.createElement('ol');
    allCardsList.className = 'nihss-card-all-list';
    cards.forEach(card => {
        const row = document.createElement('li');
        row.textContent = card.textContent.trim();
        allCardsList.append(row);
    });
    allCards.append(allCardsList);
    deck.before(allCardsHeading);
    deck.before(allCards);

    const deckHeading = document.createElement('h2');
    deckHeading.className = 'nihss-card-section-heading nihss-card-deck-heading';
    deckHeading.id = 'nihss-card-deck-heading';
    deckHeading.textContent = 'Individual Cards';
    deck.setAttribute('aria-labelledby', deckHeading.id);
    deck.removeAttribute('aria-label');
    deck.before(deckHeading);

    const fitAllCardLines = () => {
        allCardsList.querySelectorAll('li').forEach(row => {
            const range = document.createRange();
            range.selectNodeContents(row);
            const style = window.getComputedStyle(row);
            const availableWidth = row.clientWidth
                - Number.parseFloat(style.paddingLeft)
                - Number.parseFloat(style.paddingRight);
            if (availableWidth <= 0) return;

            let minSize = 8;
            let maxSize = 48;
            for (let attempt = 0; attempt < 12; attempt += 1) {
                const candidate = (minSize + maxSize) / 2;
                row.style.fontSize = `${candidate}px`;
                if (range.getBoundingClientRect().width <= availableWidth * 0.99) {
                    minSize = candidate;
                } else {
                    maxSize = candidate;
                }
            }
            row.style.fontSize = `${minSize}px`;
        });
    };

    window.addEventListener('resize', fitAllCardLines, { passive: true });
    fitAllCardLines();

    let currentIndex = 0;

    function showCard(index) {
        currentIndex = Math.max(0, Math.min(index, cards.length - 1));

        cards.forEach((card, cardIndex) => {
            card.hidden = cardIndex !== currentIndex;
            card.setAttribute('role', 'group');
            card.setAttribute('aria-label', `Card ${cardIndex + 1} of ${cards.length}`);
        });

        status.textContent = `Card ${currentIndex + 1} of ${cards.length}`;
        previousButton.disabled = currentIndex === 0;
        nextButton.disabled = currentIndex === cards.length - 1;
    }

    previousButton.addEventListener('click', () => showCard(currentIndex - 1));
    nextButton.addEventListener('click', () => showCard(currentIndex + 1));

    const fontControls = document.createElement('div');
    fontControls.className = 'nihss-card-font-controls';
    fontControls.setAttribute('role', 'group');
    fontControls.setAttribute('aria-label', 'Adjust card text size');

    const fontControlsLabel = document.createElement('span');
    fontControlsLabel.textContent = 'Text size';
    fontControls.append(fontControlsLabel);

    const decreaseFontButton = document.createElement('button');
    decreaseFontButton.className = 'nihss-card-font-button';
    decreaseFontButton.type = 'button';
    decreaseFontButton.setAttribute('aria-label', 'Decrease card text size');
    decreaseFontButton.textContent = 'A−';
    fontControls.append(decreaseFontButton);

    const increaseFontButton = document.createElement('button');
    increaseFontButton.className = 'nihss-card-font-button';
    increaseFontButton.type = 'button';
    increaseFontButton.setAttribute('aria-label', 'Increase card text size');
    increaseFontButton.textContent = 'A+';
    fontControls.append(increaseFontButton);

    const cardContent = deck.querySelector('.nihss-card-phrases');
    deck.append(fontControls);
    const originalFontControlsNextSibling = fontControls.nextSibling;
    const isWordDeck = cardType === 'word';
    const minFontSize = isWordDeck ? 32 : 20;
    const maxFontSize = isWordDeck ? 72 : 48;
    let fontSize = isWordDeck
        ? 48
        : Number.parseFloat(window.getComputedStyle(cards[0]).fontSize);

    function updateFontSize(nextSize) {
        fontSize = Math.max(minFontSize, Math.min(maxFontSize, nextSize));
        cardContent.style.setProperty('--nihss-card-font-size', `${fontSize}px`);
        decreaseFontButton.disabled = fontSize <= minFontSize;
        increaseFontButton.disabled = fontSize >= maxFontSize;
    }

    decreaseFontButton.addEventListener('click', () => updateFontSize(fontSize - 2));
    increaseFontButton.addEventListener('click', () => updateFontSize(fontSize + 2));
    updateFontSize(fontSize);

    if (isSpanishWordDeck) {
        const promptAudio = document.createElement('div');
        promptAudio.className = 'nihss-card-prompt-audio';
        promptAudio.setAttribute('aria-label', 'NIHSS 10 audio prompts');

        const audioPrompts = [
            { label: 'Prompt reading', file: 'Spanish-NIHSS-10-option1.mp3' },
            { label: 'Prompt speech', file: 'Spanish-NIHSS-10-option2.mp3' }
        ];
        const promptPlayers = [];

        audioPrompts.forEach(({ label, file }) => {
            const promptRow = document.createElement('div');
            promptRow.className = 'nihss-card-prompt-audio-row';

            const playButton = document.createElement('button');
            playButton.className = 'nihss-card-prompt-play';
            playButton.type = 'button';
            playButton.setAttribute('aria-label', `Play ${label}`);
            playButton.innerHTML = '<span aria-hidden="true">&#9654;</span>';

            const caption = document.createElement('span');
            caption.className = 'nihss-card-prompt-caption';
            caption.textContent = label;

            const audio = document.createElement('audio');
            audio.preload = 'none';
            audio.src = new URL(`../../audio/SPA/NIHSS/${file}`, document.baseURI).href;

            const setPlaying = isPlaying => {
                playButton.setAttribute('aria-label', `${isPlaying ? 'Pause' : 'Play'} ${label}`);
                playButton.innerHTML = `<span aria-hidden="true">${isPlaying ? '&#10074;&#10074;' : '&#9654;'}</span>`;
            };

            playButton.addEventListener('click', async () => {
                if (!audio.paused) {
                    audio.pause();
                    setPlaying(false);
                    return;
                }

                promptPlayers.forEach(({ audio: otherAudio, setPlaying: updateOther }) => {
                    if (otherAudio !== audio && !otherAudio.paused) {
                        otherAudio.pause();
                        updateOther(false);
                    }
                });

                try {
                    await audio.play();
                    setPlaying(true);
                } catch (error) {
                    setPlaying(false);
                    console.error(`Unable to play ${label} audio:`, error);
                }
            });

            audio.addEventListener('ended', () => setPlaying(false));
            audio.addEventListener('pause', () => setPlaying(false));
            promptPlayers.push({ audio, setPlaying });
            promptRow.append(playButton, caption, audio);
            promptAudio.append(promptRow);
        });

        deck.querySelector('.nihss-card-deck-controls').after(promptAudio);
    }

    const expandButton = document.createElement('button');
    expandButton.className = 'nihss-card-expand-button';
    expandButton.type = 'button';
    expandButton.setAttribute('aria-label', 'Expand individual card deck');
    expandButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5" /></svg>';
    cardContent.append(expandButton);

    const deckDialog = document.createElement('dialog');
    deckDialog.className = 'nihss-card-deck-dialog';
    deckDialog.setAttribute('aria-label', 'Expanded individual card deck');

    const closeButton = document.createElement('button');
    closeButton.className = 'nihss-card-dialog-close';
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close expanded card deck');
    closeButton.textContent = '×';
    const originalDeckParent = deck.parentElement;
    deckDialog.append(closeButton);
    document.body.append(deckDialog);

    let originalDeckNextSibling = null;

    const restoreDeck = () => {
        if (deck.parentElement !== originalDeckParent) {
            originalDeckParent.insertBefore(deck, originalDeckNextSibling);
        }
        deck.insertBefore(fontControls, originalFontControlsNextSibling);
        expandButton.focus({ preventScroll: true });
    };

    expandButton.addEventListener('click', () => {
        originalDeckNextSibling = deck.nextSibling;
        deckDialog.append(deck);
        deck.insertBefore(fontControls, cardContent);
        deckDialog.showModal();
        deckDialog.classList.add('is-open');
    });

    const closeDeckDialog = () => {
        if (deckDialog.open) deckDialog.close();
        deckDialog.classList.remove('is-open');
        restoreDeck();
    };

    closeButton.addEventListener('click', closeDeckDialog);
    deckDialog.addEventListener('click', event => {
        if (event.target === deckDialog) closeDeckDialog();
    });
    deckDialog.addEventListener('cancel', event => {
        event.preventDefault();
        closeDeckDialog();
    });
    deckDialog.addEventListener('close', () => {
        deckDialog.classList.remove('is-open');
        restoreDeck();
    });

    showCard(0);
});
