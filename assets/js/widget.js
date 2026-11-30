document.addEventListener("DOMContentLoaded", async () => {
  let exerciseRecords;
  try {
    const response = await fetch("data/data.json");
    if (!response.ok) {
      throw new Error(`Помилка завантаження списку вправ: ${response.status}`);
    }
    exerciseRecords = await response.json();
    const expectedIds = ["478", "box", "longexhale", "belly", "calm"];
    if (
      !Array.isArray(exerciseRecords) ||
      exerciseRecords.length !== expectedIds.length ||
      exerciseRecords.some((exercise, index) =>
        !exercise ||
        exercise.id !== expectedIds[index] ||
        !exercise.calculator ||
        !Array.isArray(exercise.phases)
      )
    ) {
      throw new Error("У data/data.json мають бути п’ять повних записів вправ у визначеному порядку.");
    }
  } catch (error) {
    console.error("Не вдалося завантажити вправи з data/data.json.", error);
    const result = document.getElementById("widget-result");
    if (result) {
      const message = document.createElement("p");
      message.setAttribute("role", "alert");
      message.textContent = "Не вдалося завантажити вправи. Спробуйте оновити сторінку.";
      result.replaceChildren(message);
    }
    document.querySelectorAll(".mood-card").forEach((button) => {
      button.disabled = true;
    });
    return;
  }

  const exercises = Object.fromEntries(
    exerciseRecords.map((record) => [
      record.id,
      {
        name: record.title,
        moodId: record.moodId,
        moodLabel: record.moodLabel,
        durationSeconds: record.duration,
        cycleSeconds: record.cycleDuration,
        cycles: record.calculator.cycles,
        calculatorMinutes: record.calculatorMinutes,
        goal: record.calculator.goal,
        stress: record.calculator.stressLevel,
        phases: record.phases,
        hint: record.hint,
      },
    ]),
  );
  const moodExerciseIds = Object.fromEntries(
    Object.entries(exercises).map(([id, exercise]) => [exercise.moodId, id]),
  );

  const durationInput = document.getElementById("duration-minutes");
  const goalSelect = document.getElementById("goal-select");
  const stressInput = document.getElementById("stress-level");
  const stressValue = document.getElementById("stress-value");
  const silenceOption = document.getElementById("silence-opt");
  const durationError = document.getElementById("error-duration");
  const resultPlaceholder = document.getElementById("widget-placeholder");
  const resultExercise = document.getElementById("result-exercise");
  const resultCycles = document.getElementById("result-cycles");
  const resultSession = document.getElementById("result-session");
  const resultSessionsDay = document.getElementById("result-sessions-day");
  const resultTotal = document.getElementById("result-total");
  const results = [
    resultExercise,
    resultCycles,
    resultSession,
    resultSessionsDay,
    resultTotal,
  ];

  if (
    !durationInput ||
    !goalSelect ||
    !stressInput ||
    !stressValue ||
    !silenceOption ||
    !durationError ||
    !resultPlaceholder ||
    results.some((result) => !result)
  ) {
    throw new Error("Не знайдено необхідні елементи калькулятора дихальної практики.");
  }

  const moodButtons = document.querySelectorAll(".mood-card");
  const timer = document.getElementById("timer");
  const exerciseName = document.getElementById("exercise-name");
  const exerciseMessage = document.getElementById("exercise-message");
  const exerciseControl = document.getElementById("timer-start");
  const exercisePhase = document.getElementById("exercise-phase");
  const cycleProgress = document.getElementById("cycle-progress");
  const breathingCircle = document.getElementById("breathing-circle");
  const squareBreathing = document.getElementById("square-breathing");
  const squareDot = document.getElementById("square-dot");
  const exerciseHint = document.getElementById("exercise-hint");

  if (
    !timer ||
    !exerciseName ||
    !exerciseMessage ||
    !exerciseControl ||
    !exercisePhase ||
    !cycleProgress ||
    !breathingCircle ||
    !squareBreathing ||
    !squareDot ||
    !exerciseHint
  ) {
    throw new Error("Не знайдено необхідні елементи таймера дихальної практики.");
  }

  let activeExercise;
  let activeExerciseId;
  let calculatorExerciseId;
  let timerMode = "default";
  let durationSeconds = 0;
  let plannedCycles = 0;
  let elapsedMilliseconds = 0;
  let silenceSeconds = 0;
  let intervalId;
  let lastTimestamp = 0;
  let lastPhaseIndex = -1;
  let isRunning = false;
  let squareAnimation;
  let durationTouched = false;

  const formatDuration = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return remainingSeconds === 0
      ? `${minutes} хв`
      : `${minutes} хв ${remainingSeconds} с`;
  };

  const clearResults = () => {
    results.forEach((result) => {
      result.textContent = "—";
    });
    resultPlaceholder.classList.remove("hidden");
  };

  const showDurationError = () => {
    durationError.textContent = "Введіть тривалість від 1 до 10 хв";
    durationError.classList.remove("hidden");
    durationError.classList.add("text-red-700");
    durationError.setAttribute("role", "alert");
    durationInput.setAttribute("aria-invalid", "true");
    durationInput.classList.remove(
      "border-[#8FD1C2]",
      "focus:border-[#2F6F9F]",
      "focus:ring-[#2F6F9F]",
    );
    durationInput.classList.add(
      "border-red-500",
      "focus:border-red-500",
      "focus:ring-red-500",
    );
  };

  const clearDurationError = () => {
    durationError.textContent = "";
    durationError.classList.add("hidden");
    durationError.classList.remove("text-red-700");
    durationError.removeAttribute("role");
    durationInput.setAttribute("aria-invalid", "false");
    durationInput.classList.remove(
      "border-red-500",
      "focus:border-red-500",
      "focus:ring-red-500",
    );
    durationInput.classList.add(
      "border-[#8FD1C2]",
      "focus:border-[#2F6F9F]",
      "focus:ring-[#2F6F9F]",
    );
  };

  const updateTimerDisplay = (remainingSeconds) => {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    timer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    timer.dateTime = `PT${remainingSeconds}S`;
  };

  const getPhaseAt = (elapsedSeconds) => {
    const cycleNumber = Math.floor(elapsedSeconds / activeExercise.cycleSeconds) + 1;
    const cycleOffset = elapsedSeconds % activeExercise.cycleSeconds;
    let phaseStart = 0;

    for (let index = 0; index < activeExercise.phases.length; index += 1) {
      const phase = activeExercise.phases[index];
      if (cycleOffset < phaseStart + phase.seconds) {
        return { index, cycleNumber, phase, secondsLeft: phaseStart + phase.seconds - cycleOffset };
      }
      phaseStart += phase.seconds;
    }

    const index = activeExercise.phases.length - 1;
    return {
      index,
      cycleNumber,
      phase: activeExercise.phases[index],
      secondsLeft: activeExercise.phases[index].seconds,
    };
  };

  const getSquareTransform = (position) => {
    const side = squareBreathing.getBoundingClientRect().width || 170;
    const border = parseFloat(getComputedStyle(squareBreathing).borderLeftWidth) || 2;
    const offset = side / 2 - border / 2;
    const offsets = {
      "top-left": [-offset, -offset],
      "top-right": [offset, -offset],
      "bottom-right": [offset, offset],
      "bottom-left": [-offset, offset],
    };
    const [x, y] = offsets[position];
    return `translate(-50%, -50%) translate(${x}px, ${y}px)`;
  };

  const stopSquareAnimation = () => {
    if (squareAnimation) {
      squareAnimation.cancel();
      squareAnimation = undefined;
    }
  };

  const applyPhase = (info, animate) => {
    exercisePhase.textContent = info.phase.label;
    cycleProgress.textContent = `Цикл ${Math.min(info.cycleNumber, plannedCycles)} з ${plannedCycles}`;

    if (activeExerciseId === "box") {
      const position = info.phase.position;
      const target = getSquareTransform(position);
      if (
        animate &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        typeof squareDot.animate === "function"
      ) {
        const previousPhase =
          activeExercise.phases[
            (info.index - 1 + activeExercise.phases.length) %
              activeExercise.phases.length
          ];
        stopSquareAnimation();
        squareDot.style.transform = getSquareTransform(previousPhase.position);
        squareAnimation = squareDot.animate(
          [
            { transform: getSquareTransform(previousPhase.position) },
            { transform: target },
          ],
          { duration: info.phase.seconds * 1000, easing: "linear", fill: "forwards" },
        );
      } else {
        squareDot.style.transform = target;
      }
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    breathingCircle.style.transitionDuration = `${info.phase.seconds}s`;
    breathingCircle.classList.toggle("scale-110", info.phase.animation !== "exhale");
    breathingCircle.classList.toggle("scale-90", info.phase.animation === "exhale");
  };

  const updateTimer = () => {
    if (!isRunning || !activeExercise) return;

    const elapsedSeconds = elapsedMilliseconds / 1000;
    const remaining = Math.max(0, Math.ceil(durationSeconds - elapsedSeconds));
    updateTimerDisplay(remaining);

    if (timerMode === "calculator" && silenceSeconds > 0 && elapsedSeconds >= durationSeconds - silenceSeconds) {
      exercisePhase.textContent = "Хвилина тиші";
      cycleProgress.textContent = `Цикл ${plannedCycles} з ${plannedCycles}`;
      breathingCircle.classList.add("hidden");
      squareBreathing.classList.add("hidden");
    } else {
      const breathingElapsed = Math.min(elapsedSeconds, durationSeconds - (timerMode === "calculator" ? silenceSeconds : 0));
      const info = getPhaseAt(Math.floor(breathingElapsed));
      if (info.index !== lastPhaseIndex || elapsedSeconds < 0.1) {
        lastPhaseIndex = info.index;
        applyPhase(info, true);
      }
    }

    if (elapsedSeconds >= durationSeconds) {
      window.clearInterval(intervalId);
      intervalId = undefined;
      isRunning = false;
      stopSquareAnimation();
      updateTimerDisplay(0);
      exerciseControl.disabled = true;
      exerciseControl.textContent = "Завершено";
      exerciseMessage.textContent = "Вправу завершено. Дайте собі хвилину перепочити.";
      return;
    }

    intervalId = window.setTimeout(() => {
      const currentTimestamp = performance.now();
      elapsedMilliseconds += currentTimestamp - lastTimestamp;
      lastTimestamp = currentTimestamp;
      updateTimer();
    }, 100);
  };

  const startTimer = () => {
    if (isRunning || !activeExercise || durationSeconds <= 0) return;
    isRunning = true;
    exerciseControl.textContent = "Пауза";
    lastTimestamp = performance.now();
    if (squareAnimation) squareAnimation.play();
    updateTimer();
  };

  const selectExercise = (
    exerciseId,
    { autoStart = false, mode = "default", cycles, silence = 0 } = {},
  ) => {
    const exercise = exercises[exerciseId];
    if (!exercise) return false;
    if (
      mode === "calculator" &&
      (!Number.isInteger(cycles) ||
        cycles < 1 ||
        ![0, 60].includes(silence))
    ) {
      return false;
    }

    window.clearTimeout(intervalId);
    intervalId = undefined;
    stopSquareAnimation();
    activeExercise = exercise;
    activeExerciseId = exerciseId;
    timerMode = mode;
    plannedCycles = mode === "calculator" ? cycles : exercise.cycles;
    silenceSeconds = mode === "calculator" ? silence : 0;
    const breathingDuration =
      mode === "calculator" ? cycles * exercise.cycleSeconds : exercise.durationSeconds;
    durationSeconds = breathingDuration + silenceSeconds;
    elapsedMilliseconds = 0;
    lastPhaseIndex = -1;
    isRunning = false;
    moodButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.mood === exercise.moodId));
    });
    exerciseName.textContent = exercise.name;
    exerciseMessage.textContent = autoStart
      ? `Вправа для стану «${exercise.moodLabel.toLowerCase()}» почалася. Дихайте у комфортному для вас темпі.`
      : `Вправа для стану «${exercise.moodLabel.toLowerCase()}» готова. Почніть, коли будете готові.`;
    exerciseHint.classList.toggle("hidden", !exercise.hint);
    breathingCircle.classList.toggle("hidden", exerciseId === "box");
    squareBreathing.classList.toggle("hidden", exerciseId !== "box");
    breathingCircle.classList.remove("scale-110");
    breathingCircle.classList.add("scale-90");
    exerciseControl.disabled = false;
    exerciseControl.textContent = autoStart ? "Пауза" : "Почати";
    updateTimerDisplay(durationSeconds);
    applyPhase(getPhaseAt(0), false);

    if (autoStart) startTimer();
    return true;
  };

  const updateWidget = () => {
    stressValue.textContent = stressInput.value;
    const rawMinutes = durationInput.value.trim();
    const minutes = Number(rawMinutes);
    const validDuration =
      rawMinutes !== "" &&
      Number.isFinite(minutes) &&
      minutes >= 1 &&
      minutes <= 10;

    if (!validDuration) {
      if (durationTouched) {
        showDurationError();
      } else {
        clearDurationError();
      }
      clearResults();
      return;
    }

    clearDurationError();
    const stress = Number(stressInput.value);
    if (!Number.isInteger(stress) || stress < 1 || stress > 10) {
      clearResults();
      return;
    }

    const preferredExercise =
      calculatorExerciseId && exercises[calculatorExerciseId];
    const selectedExercise =
      preferredExercise && preferredExercise.goal === goalSelect.value
        ? [calculatorExerciseId, preferredExercise]
        : Object.entries(exercises).find(
            ([, exercise]) => exercise.goal === goalSelect.value,
          );
    if (!selectedExercise) {
      clearResults();
      return;
    }
    const [exerciseId, exercise] = selectedExercise;
    const cycles = Math.floor((minutes * 60) / exercise.cycleSeconds);
    if (cycles < 1) {
      clearResults();
      return;
    }

    resultPlaceholder.classList.add("hidden");
    const silence = silenceOption.checked ? 60 : 0;
    const breathingSeconds = cycles * exercise.cycleSeconds;
    const sessionSeconds = breathingSeconds + silence;
    const sessionsPerDay = stress <= 3 ? 1 : stress <= 6 ? 2 : 3;
    const totalSeconds = sessionSeconds * sessionsPerDay;
    const exerciseLink = document.createElement("a");
    exerciseLink.textContent = exercise.name;
    exerciseLink.href = "#timer-card";
    exerciseLink.setAttribute("aria-label", `Перейти до вправи: ${exercise.name}`);
    exerciseLink.classList.add(
      "text-[#2F6F9F]",
      "dark:text-sky-300",
      "underline",
      "hover:text-[#245A82]",
      "dark:hover:text-sky-200",
      "focus:outline-none",
      "focus:ring-2",
      "focus:ring-[#2F6F9F]",
      "dark:focus:ring-sky-300",
      "rounded",
    );
    exerciseLink.addEventListener("click", () => {
      document.dispatchEvent(
        new CustomEvent("breathein:select-exercise", {
          detail: { exerciseId, cycles, silenceSeconds: silence },
        }),
      );
    });
    resultExercise.replaceChildren(exerciseLink);
    resultCycles.textContent = String(cycles);
    resultSession.textContent = formatDuration(sessionSeconds);
    resultSessionsDay.textContent = String(sessionsPerDay);
    resultTotal.textContent = formatDuration(totalSeconds);
  };

  durationInput.addEventListener("focus", () => {
    durationTouched = true;
  });
  durationInput.addEventListener("input", () => {
    durationTouched = true;
    updateWidget();
  });
  durationInput.addEventListener("blur", () => {
    durationTouched = true;
    updateWidget();
  });
  stressInput.addEventListener("input", updateWidget);
  goalSelect.addEventListener("change", () => {
    calculatorExerciseId = undefined;
    updateWidget();
  });
  silenceOption.addEventListener("change", updateWidget);

  moodButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const exerciseId = moodExerciseIds[button.dataset.mood];
      selectExercise(exerciseId, { autoStart: true });
    });
  });

  document.addEventListener("breathein:select-exercise", (event) => {
    const detail = event.detail;
    if (
      detail &&
      typeof detail.exerciseId === "string" &&
      selectExercise(detail.exerciseId, {
        mode: "calculator",
        cycles: detail.cycles,
        silence: detail.silenceSeconds,
      })
    ) {
      window.setTimeout(() => exerciseControl.focus({ preventScroll: true }), 0);
    }
  });

  document.querySelectorAll(".header details a").forEach((link) => {
    link.addEventListener("click", () => {
      link.closest("details").open = false;
    });
  });

  exerciseControl.addEventListener("click", () => {
    if (!activeExercise) return;
    if (isRunning) {
      elapsedMilliseconds = Math.min(elapsedMilliseconds, durationSeconds * 1000);
      window.clearTimeout(intervalId);
      intervalId = undefined;
      isRunning = false;
      if (squareAnimation) squareAnimation.pause();
      exerciseControl.textContent = "Продовжити";
      exerciseMessage.textContent = "Вправу призупинено. Продовжуйте, коли будете готові.";
      return;
    }
    startTimer();
    if (isRunning) {
      exerciseMessage.textContent = "Вправа триває. Дихайте у комфортному для вас темпі.";
    }
  });

  updateWidget();
  const params = new URLSearchParams(window.location.search);
  const requestedExercise = params.get("exercise");
  const requestedMood = params.get("mood");
  const selectedExercise = requestedExercise && exercises[requestedExercise];

  if (selectedExercise) {
    calculatorExerciseId = requestedExercise;
    durationInput.value = String(selectedExercise.calculatorMinutes);
    goalSelect.value = selectedExercise.goal;
    stressInput.value = String(selectedExercise.stress);
    updateWidget();
    const cycles = selectedExercise.cycles;
    selectExercise(requestedExercise, { mode: "calculator", cycles });
    document.getElementById("timer-card").scrollIntoView({ behavior: "smooth" });
  } else if (requestedMood && moodExerciseIds[requestedMood]) {
    const exerciseId = moodExerciseIds[requestedMood];
    selectExercise(exerciseId);
    document.getElementById("steps").scrollIntoView({ behavior: "smooth" });
  }
});
