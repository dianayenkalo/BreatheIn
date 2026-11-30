document.addEventListener("DOMContentLoaded", () => {
  const textElement = document.getElementById("typed-text");
  if (!textElement || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const phrases = [
    "Без реєстрації.",
    "Повністю анонімно.",
    "У вашому темпі.",
  ];
  let phraseIndex = 0;
  let characterIndex = 0;
  let deleting = false;
  textElement.textContent = "";

  const animateText = () => {
    const phrase = phrases[phraseIndex];

    if (deleting) {
      characterIndex -= 1;
      textElement.textContent = phrase.slice(0, characterIndex);
      if (characterIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        window.setTimeout(animateText, 250);
        return;
      }
      window.setTimeout(animateText, 35);
      return;
    }

    characterIndex += 1;
    textElement.textContent = phrase.slice(0, characterIndex);
    if (characterIndex === phrase.length) {
      deleting = true;
      window.setTimeout(animateText, 1400);
      return;
    }
    window.setTimeout(animateText, 65);
  };

  window.setTimeout(animateText, 250);
});
