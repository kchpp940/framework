let copyButtonTemplate = null;

function getCopyButtonTemplate() {
  if (!copyButtonTemplate) {
    copyButtonTemplate = document.createElement("template");
    copyButtonTemplate.innerHTML = '<button title="Copy code" class="observablehq-pre-copy"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6C2 5.44772 2.44772 5 3 5H10C10.5523 5 11 5.44772 11 6V13C11 13.5523 10 14 10 14H3C2.44772 14 2 13.5523 2 13V6Z M4 2.00004L12 2.00001C13.1046 2 14 2.89544 14 4.00001V12"></path></svg></button>';
  }
  return copyButtonTemplate;
}

export function enableCopyButtons() {
  const copyButton = getCopyButtonTemplate();
  for (const pre of document.querySelectorAll("pre:not([data-copy=none])")) {
    const parent = pre.parentNode;
    if (parent.classList.contains("observablehq-pre-container")) continue;
    const div = parent.insertBefore(document.createElement("div"), pre);
    div.className = "observablehq-pre-container";
    Object.assign(div.dataset, pre.dataset);
    const button = copyButton.content.cloneNode(true).firstChild;
    button.addEventListener("click", copy);
    button._copyHandler = copy;
    div.appendChild(button);
    div.appendChild(pre);
  }
}

export async function copy({currentTarget: target}) {
  await navigator.clipboard.writeText(target.nextElementSibling.textContent.trim());
  const [animation] = target.getAnimations({subtree: true});
  if (animation) animation.currentTime = 0;
  target.classList.add("observablehq-pre-copied");
  target.addEventListener("animationend", () => target.classList.remove("observablehq-pre-copied"), {once: true});
}
