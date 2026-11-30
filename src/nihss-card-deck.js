document.querySelectorAll('.nihss-card-deck').forEach(deck => {
    const cards = [...deck.querySelectorAll('.nihss-card-phrases > p')];
    const previousButton = deck.querySelector('[data-card-direction="previous"]');
    const nextButton = deck.querySelector('[data-card-direction="next"]');
    const status = deck.querySelector('.nihss-card-deck-status');

    if (!cards.length || !previousButton || !nextButton || !status) return;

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
    showCard(0);
});
