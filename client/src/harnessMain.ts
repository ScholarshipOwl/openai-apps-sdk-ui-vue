import { createApp } from "vue";
import App from "./App.vue";
import { installOpenAiMock } from "./harness/openaiMock";

const controls = installOpenAiMock();

function byId<T extends HTMLElement>(id: string) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id} in harness.html`);
  return el as T;
}

const toggleThemeBtn = byId<HTMLButtonElement>("harness-toggle-theme");
const maxHeightRange = byId<HTMLInputElement>("harness-max-height");
const maxHeightValue = byId<HTMLSpanElement>("harness-max-height-value");
const resetBtn = byId<HTMLButtonElement>("harness-reset");

let theme: "light" | "dark" = "light";

toggleThemeBtn.addEventListener("click", () => {
  theme = theme === "light" ? "dark" : "light";
  controls.setTheme(theme);
});

const syncMaxHeight = () => {
  const n = Number(maxHeightRange.value);
  maxHeightValue.textContent = String(n);
  controls.setMaxHeight(n);
};

maxHeightRange.addEventListener("input", syncMaxHeight);
syncMaxHeight();

resetBtn.addEventListener("click", () => {
  controls.reset();
});

createApp(App).mount("#app");
