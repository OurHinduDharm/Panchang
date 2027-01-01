// Adds the Blogger template's main-content anchor to first-party navigation links.
// Keep existing fragments intact: they may identify a specific section or event.
const BLOGGER_ORIGIN = "https://ourhindudharm.blogspot.com";
const CONTENT_HASH = "#ohd-content";
const installedRoots = new WeakMap();

function isContentPagePath(pathname) {
  return pathname === "/" ||
    /^\/p\/[^/]+\.html$/i.test(pathname) ||
    /^\/\d{4}\/\d{2}\/[^/]+\.html$/i.test(pathname);
}

export function bloggerContentAnchorUrl(value, base) {
  if (typeof value !== "string" || !value.trim()) return value;
  try {
    const url = new URL(value, base || BLOGGER_ORIGIN);
    if (url.hostname !== "ourhindudharm.blogspot.com" ||
        !["https:", "http:"].includes(url.protocol) ||
        !isContentPagePath(url.pathname) ||
        url.hash) return value;
    url.hash = CONTENT_HASH;
    return url.href;
  } catch {
    return value;
  }
}

export function installBloggerContentAnchors(root) {
  if (!root || typeof root.querySelectorAll !== "function") return () => {};
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  if (!doc) return () => {};
  const observedRoot = root.nodeType === 9 ? (root.documentElement || root) : root;
  const existing = installedRoots.get(observedRoot);
  if (existing) return existing.disconnect;

  function update(anchor) {
    if (!anchor || anchor.nodeType !== 1 ||
        (anchor.matches && !anchor.matches("a[href]")) ||
        (anchor.getAttribute && anchor.hasAttribute("data-ohd-no-content-anchor"))) return;
    const href = anchor.getAttribute?.("href");
    if (!href) return;
    const next = bloggerContentAnchorUrl(href, doc.baseURI);
    if (next && next !== href) anchor.setAttribute("href", next);
  }

  function visit(node) {
    if (!node) return;
    if (node.nodeType === 1) {
      update(node);
      if (typeof node.querySelectorAll === "function") {
        node.querySelectorAll("a[href]").forEach(update);
      }
    } else if (node.nodeType === 9 && typeof node.querySelectorAll === "function") {
      node.querySelectorAll("a[href]").forEach(update);
    }
  }

  visit(root);
  const Observer = doc.defaultView?.MutationObserver;
  let observer = null;
  if (typeof Observer === "function") {
    observer = new Observer(records => {
      for (const record of records) {
        if (record.type === "attributes") update(record.target);
        for (const node of record.addedNodes || []) visit(node);
      }
    });
    observer.observe(observedRoot, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["href"]
    });
  }

  const disconnect = () => {
    observer?.disconnect();
    installedRoots.delete(observedRoot);
  };
  installedRoots.set(observedRoot, {observer, disconnect});
  return disconnect;
}

// Also self-install when loaded directly by a Blogger page snippet.
if (typeof document !== "undefined") installBloggerContentAnchors(document);
