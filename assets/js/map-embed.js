document.addEventListener("DOMContentLoaded", () => {
  const placeholder = document.getElementById("mapPlaceholder");
  const button = document.getElementById("showMapButton");

  if (!placeholder || !button) return;

  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.className = "h-full w-full";
    frame.width = "560";
    frame.height = "420";
    frame.src =
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1616.5336240285098!2d23.986607763540476!3d49.819246444756175!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x473ae79dc43616a5%3A0x5633b744decfde4e!2zNyDQv9GB0LjRhdC-0L3QtdCy0YDQvtC70L7Qs9GW0YfQvdC1INCy0ZbQtNC00ZbQu9C10L3QvdGPINCa0J3QnyDQm9Ce0KAg0JvQntCa0J_Qmw!5e0!3m2!1suk!2sua!4v1793656669503!5m2!1suk!2sua";
    frame.title = "Карта: розташування відділення, Львів";
    frame.loading = "lazy";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;

    placeholder.replaceWith(frame);
    frame.focus();
  });
});
