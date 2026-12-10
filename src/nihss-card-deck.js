document.querySelectorAll('.nihss-card-deck').forEach(deck => {
    const cards = [...deck.querySelectorAll('.nihss-card-phrases > p')];
    const previousButton = deck.querySelector('[data-card-direction="previous"]');
    const nextButton = deck.querySelector('[data-card-direction="next"]');
    const status = deck.querySelector('.nihss-card-deck-status');

    if (!cards.length || !previousButton || !nextButton || !status) return;

    const allCards = document.createElement('details');
    allCards.className = 'nihss-card-all';

    const allCardsSummary = document.createElement('summary');
    allCardsSummary.textContent = `Show all cards (${cards.length})`;
    allCards.append(allCardsSummary);

    const allCardsList = document.createElement('ol');
    allCardsList.className = 'nihss-card-all-list';
    cards.forEach(card => {
        const row = document.createElement('li');
        row.textContent = card.textContent.trim();
        allCardsList.append(row);
    });
    allCards.append(allCardsList);
    deck.append(allCards);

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

    deck.insertBefore(fontControls, allCards);

    const cardContent = deck.querySelector('.nihss-card-phrases');
    let fontSize = Number.parseFloat(window.getComputedStyle(cards[0]).fontSize);
    const minFontSize = 20;
    const maxFontSize = 48;

    function updateFontSize(nextSize) {
        fontSize = Math.max(minFontSize, Math.min(maxFontSize, nextSize));
        cardContent.style.setProperty('--nihss-card-font-size', `${fontSize}px`);
        decreaseFontButton.disabled = fontSize <= minFontSize;
        increaseFontButton.disabled = fontSize >= maxFontSize;
    }

    decreaseFontButton.addEventListener('click', () => updateFontSize(fontSize - 2));
    increaseFontButton.addEventListener('click', () => updateFontSize(fontSize + 2));
    updateFontSize(fontSize);

    showCard(0);
});
