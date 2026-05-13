export function injectStylesheet(href) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.crossOrigin = "";
  link.href = href;
  document.head.appendChild(link);
  return link;
}

export function removeStylesheet(href) {
  const link = document.head.querySelector(`link[rel="stylesheet"][href="${href}"]`);
  if (link) {
    link.remove();
    return true;
  }
  return false;
}

export function updateStylesheet(oldHref, newHref) {
  const link = document.head.querySelector(`link[rel="stylesheet"][href="${oldHref}"]`);
  if (link) {
    link.href = newHref;
    return link;
  }
  return null;
}

export function applyStylesheetChanges(added = [], removed = []) {
  if (added.length === 1 && removed.length === 1) {
    const link = updateStylesheet(removed[0], added[0]);
    if (link) return [link];
  }
  
  const results = [];
  for (const href of added) {
    results.push(injectStylesheet(href));
  }
  for (const href of removed) {
    removeStylesheet(href);
  }
  return results;
}
