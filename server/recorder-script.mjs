/** Injected into page context for RPA recording (monkey-see-monkey-do style). */
export const RECORDER_SCRIPT = `
(function () {
  if (window.__rocketRecorderActive) return true;
  window.__rocketRecorderActive = true;

  function cssEscape(value) {
    if (window.CSS && CSS.escape) return CSS.escape(value);
    return String(value).replace(/[^a-zA-Z0-9_-]/g, "\\\\$&");
  }

  function getSelector(el) {
    if (!el || el.nodeType !== 1) return "body";
    if (el.id) return "#" + cssEscape(el.id);
    var testId = el.getAttribute("data-testid");
    if (testId) return '[data-testid="' + testId.replace(/"/g, '\\\\"') + '"]';
    var name = el.getAttribute("name");
    if (name && /^(INPUT|SELECT|TEXTAREA)$/i.test(el.tagName)) {
      return el.tagName.toLowerCase() + '[name="' + name.replace(/"/g, '\\\\"') + '"]';
    }
    var parts = [];
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      var part = cur.tagName.toLowerCase();
      if (cur.id) { parts.unshift("#" + cssEscape(cur.id)); break; }
      var parent = cur.parentElement;
      if (parent) {
        var siblings = Array.from(parent.children).filter(function (c) { return c.tagName === cur.tagName; });
        if (siblings.length > 1) part += ":nth-of-type(" + (siblings.indexOf(cur) + 1) + ")";
      }
      parts.unshift(part);
      cur = parent;
    }
    return parts.join(" > ");
  }

  function pushStep(step) {
    step.timestamp = Date.now();
    step.url = location.href;
    console.log("__ROCKET_STEP__" + JSON.stringify(step));
  }

  document.addEventListener("click", function (event) {
    var el = event.target.closest('button, a, [role="button"], input, select, textarea, label') || event.target;
    pushStep({
      type: "click",
      selector: getSelector(el),
      text: (el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 120),
      ariaLabel: el.getAttribute("aria-label") || undefined,
      name: el.getAttribute("name") || undefined,
    });
  }, true);

  document.addEventListener("blur", function (event) {
    var el = event.target;
    if (!el || !/^(INPUT|TEXTAREA)$/i.test(el.tagName)) return;
    if (el.type === "password" || el.type === "hidden") return;
    pushStep({ type: "type", selector: getSelector(el), value: el.value, name: el.getAttribute("name") || undefined });
  }, true);

  document.addEventListener("change", function (event) {
    var el = event.target;
    if (!el || el.tagName !== "SELECT") return;
    pushStep({ type: "select", selector: getSelector(el), value: el.value });
  }, true);

  return true;
})();
`;

export const CLEAR_RECORDER_SCRIPT = `
window.__rocketRecorderActive = false;
true;
`;
