/** Reliable print helper for PWA / mobile browsers where window.print() is flaky. */
export function printElement(selector: string, title = "GRDA Field Card"): void {
  if (typeof window === "undefined") return;

  const source = document.querySelector(selector);
  if (!source) {
    window.print();
    return;
  }

  const html = source.outerHTML;
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map((node) => node.outerHTML)
    .join("\n");

  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.position = "fixed";
  frame.style.right = "0";
  frame.style.bottom = "0";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  document.body.appendChild(frame);

  const doc = frame.contentDocument || frame.contentWindow?.document;
  if (!doc) {
    frame.remove();
    window.print();
    return;
  }

  doc.open();
  doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  ${styles}
  <style>
    @page { size: A4; margin: 12mm; }
    body { margin: 0; background: white; color: #0f172a; }
    .field-card { box-shadow: none !important; max-width: none !important; }
  </style>
</head>
<body>${html}</body>
</html>`);
  doc.close();

  const win = frame.contentWindow;
  if (!win) {
    frame.remove();
    window.print();
    return;
  }

  const cleanup = () => {
    setTimeout(() => frame.remove(), 500);
  };

  win.focus();
  // Give styles a moment to apply, then print.
  setTimeout(() => {
    try {
      win.print();
    } catch {
      window.print();
    } finally {
      cleanup();
    }
  }, 250);
}
