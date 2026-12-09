const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.service-list, .services-accordion').forEach(list => {
  const cards = Array.from(list.querySelectorAll<HTMLDetailsElement>('details')).flatMap(details => {
    const summary = details.querySelector('summary');
    const content = details.querySelector<HTMLElement>('.service-description');
    if (!summary || !content) return [];
    return [{ details, summary, content, expanded: details.open, animation: null as Animation | null }];
  });

  const setExpanded = (card: typeof cards[number], expanded: boolean) => {
    // Capture the current frame before cancelling, so rapid clicks reverse smoothly.
    const height = card.details.open ? card.content.getBoundingClientRect().height : 0;
    const opacity = card.details.open ? getComputedStyle(card.content).opacity : '0';
    card.animation?.cancel();
    card.animation = null;
    card.expanded = expanded;

    if (reducedMotion.matches) {
      card.details.open = expanded;
      return;
    }

    // Keep native details content available until its closing animation finishes.
    card.details.open = true;
    const animation = card.content.animate([
      { height: `${height}px`, opacity },
      { height: `${expanded ? card.content.scrollHeight : 0}px`, opacity: expanded ? '1' : '0' },
    ], { duration: 280, easing: 'cubic-bezier(.2, .7, .25, 1)', fill: 'both' });

    card.animation = animation;
    animation.onfinish = () => {
      card.details.open = card.expanded;
      card.animation = null;
      animation.cancel();
    };
  };

  cards.forEach(card => {
    // Native grouping is retained without JavaScript; animate both cards when enhanced.
    card.details.removeAttribute('name');
    card.summary.addEventListener('click', event => {
      event.preventDefault();
      const expanded = !card.expanded;
      if (expanded) {
        cards.forEach(other => {
          if (other !== card && other.expanded) setExpanded(other, false);
        });
      }
      setExpanded(card, expanded);
    });
  });

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    cards.forEach(card => {
      card.animation?.cancel();
      card.animation = null;
      card.details.open = card.expanded;
    });
  });
});
