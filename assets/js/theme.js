(() => {
  const root = document.documentElement;
  let savedTheme = null;

  try {
    savedTheme = window.localStorage.getItem("theme");
  } catch {
    savedTheme = null;
  }

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialDark =
    savedTheme === "dark" || (savedTheme !== "light" && prefersDark);

  const applyTheme = (isDark, saveChoice = false) => {
    root.classList.toggle("dark", isDark);
    document.querySelectorAll(".theme-toggle").forEach((button) => {
      button.setAttribute("aria-pressed", String(isDark));
    });

    if (saveChoice) {
      try {
        window.localStorage.setItem("theme", isDark ? "dark" : "light");
      } catch {
        return;
      }
    }
  };

  applyTheme(initialDark);
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    if (event.target.closest(".theme-toggle")) {
      applyTheme(!root.classList.contains("dark"), true);
    }
  });
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".theme-toggle").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(root.classList.contains("dark")),
      );
    });
  });
})();
