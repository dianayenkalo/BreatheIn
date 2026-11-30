document.addEventListener("DOMContentLoaded", async () => {
  const list = document.querySelector("[data-exercise-list]");
  if (!list) return;

  const showError = (error) => {
    console.error("Не вдалося завантажити вправи з data/data.json.", error);
    list.setAttribute("aria-busy", "false");
    const item = document.createElement("li");
    item.className = "col-span-full";
    item.setAttribute("role", "alert");
    item.textContent = "Не вдалося завантажити вправи. Спробуйте оновити сторінку.";
    list.replaceChildren(item);
  };

  try {
    const response = await fetch("data/data.json");
    if (!response.ok) {
      throw new Error(`Помилка завантаження списку вправ: ${response.status}`);
    }

    const exercises = await response.json();
    const expectedIds = ["478", "box", "longexhale", "belly", "calm"];
    if (
      !Array.isArray(exercises) ||
      exercises.length !== expectedIds.length ||
      exercises.some((exercise, index) =>
        !exercise ||
        exercise.id !== expectedIds[index] ||
        !exercise.title ||
        !exercise.duration ||
        !exercise.description ||
        !exercise.suitableFor
      )
    ) {
      throw new Error("У data/data.json мають бути п’ять повних вправ із визначеними ідентифікаторами.");
    }

    const isPopularList = list.dataset.exerciseList === "popular";
    const headingTag = isPopularList ? "h3" : "h2";
    const shownExercises = isPopularList ? exercises.slice(0, 3) : exercises;
    const cards = shownExercises.map((exercise) => {
      const item = document.createElement("li");
      const article = document.createElement("article");
      article.className = "info-card service-card";

      const iconBox = document.createElement("div");
      iconBox.className = "icon-box";
      iconBox.setAttribute("aria-hidden", "true");
      const image = document.createElement("img");
      image.src = exercise.icon;
      image.alt = "";
      image.width = 128;
      image.height = 128;
      image.loading = "lazy";
      iconBox.append(image);

      const duration = document.createElement("p");
      duration.className = "service-duration";
      duration.textContent = `${exercise.duration} секунд`;

      const title = document.createElement(headingTag);
      title.textContent = exercise.title;

      const description = document.createElement("p");
      description.textContent = isPopularList
        ? exercise.summary
        : exercise.description;

      article.append(iconBox, duration, title, description);
      if (!isPopularList) {
        const suitableFor = document.createElement("p");
        const label = document.createElement("strong");
        label.textContent = "Підходить для: ";
        suitableFor.append(label, document.createTextNode(exercise.suitableFor));
        article.append(suitableFor);
      }

      const link = document.createElement("a");
      link.className = "button button-primary mt-4";
      link.href = `breathing.html?exercise=${encodeURIComponent(exercise.id)}`;
      link.textContent = "Почати вправу";
      article.append(link);
      item.append(article);
      return item;
    });

    list.replaceChildren(...cards);
    list.setAttribute("aria-busy", "false");
  } catch (error) {
    showError(error);
  }
});
