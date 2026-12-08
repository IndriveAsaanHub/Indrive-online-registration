const ALLOWED_IFRAME_HOSTS = [
  'accounts.google.com',
  'apis.google.com',
  'gen-lang-client-0551320845.firebaseapp.com',
  'intrepid-transit-m4cnq.firebaseapp.com',
];

function isTrustedScriptOrIframe(el: Element): boolean {
  const tag = el.tagName.toUpperCase();
  if (tag === 'SCRIPT') {
    const type = (el.getAttribute('type') || '').trim().toLowerCase();
    if (type === 'application/ld+json' || type === 'importmap') {
      return true;
    }
    const src = el.getAttribute('src') || '';
    if (!src) {
      return false;
    }
    try {
      const parsed = new URL(src, window.location.href);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
      }
      if (parsed.origin === window.location.origin) {
        return true;
      }
      return (
        parsed.href.startsWith('https://apis.google.com/') ||
        parsed.href.startsWith('https://www.gstatic.com/') ||
        parsed.href.startsWith('https://accounts.google.com/') ||
        parsed.href.startsWith('https://esm.sh/')
      );
    } catch {
      return false;
    }
  }
  if (tag === 'IFRAME') {
    const src = el.getAttribute('src') || '';
    if (!src || src === 'about:blank') {
      return true;
    }
    try {
      const parsed = new URL(src, window.location.origin);
      return (
        parsed.origin === window.location.origin ||
        ALLOWED_IFRAME_HOSTS.includes(parsed.hostname)
      );
    } catch {
      return false;
    }
  }
  return true;
}

function sanitizeNodeTree(node: Node): void {
  if (!(node instanceof Element)) return;

  const tag = node.tagName.toUpperCase();
  if ((tag === 'SCRIPT' || tag === 'IFRAME') && !isTrustedScriptOrIframe(node)) {
    node.remove();
    return;
  }

  for (const attr of Array.from(node.attributes)) {
    const name = attr.name.toLowerCase();
    const val = attr.value.trim().toLowerCase();
    if (name.startsWith('on')) {
      node.removeAttribute(attr.name);
      continue;
    }
    if (
      (name === 'href' || name === 'src' || name === 'xlink:href' || name === 'action') &&
      (val.startsWith('javascript:') || val.startsWith('data:text/html'))
    ) {
      node.removeAttribute(attr.name);
    }
  }

  for (const child of Array.from(node.children)) {
    sanitizeNodeTree(child);
  }
}

export function initRuntimeSecurityGuard(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let inspectionDetected = false;

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!event || typeof event.key !== 'string') {
      return;
    }

    const key = event.key.toUpperCase();
    const ctrlOrMeta = event.ctrlKey || event.metaKey;

    const isF12 = key === 'F12';
    const isInspectCombo =
      (event.ctrlKey && event.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
      (event.metaKey && event.altKey && (key === 'I' || key === 'J' || key === 'C'));
    const isViewSource = ctrlOrMeta && key === 'U';

    if (isF12 || isInspectCombo || isViewSource) {
      event.preventDefault();
      event.stopPropagation();
      inspectionDetected = true;
      try {
        console.clear();
      } catch {
        // Ignore console clear errors
      }
    }
  };

  const handleContextMenu = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (target) {
      const tag = target.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      ) {
        return;
      }
    }
    event.preventDefault();
  };

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const added of Array.from(mutation.addedNodes)) {
          sanitizeNodeTree(added);
        }
      } else if (mutation.type === 'attributes' && mutation.target instanceof Element) {
        const attrName = mutation.attributeName?.toLowerCase() || '';
        const attrVal = (mutation.target.getAttribute(attrName) || '').trim().toLowerCase();
        if (
          attrName.startsWith('on') ||
          ((attrName === 'href' || attrName === 'src') &&
            (attrVal.startsWith('javascript:') || attrVal.startsWith('data:text/html')))
        ) {
          mutation.target.removeAttribute(attrName);
        }
      }
    }
  });

  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }

  const consoleInterval = window.setInterval(() => {
    const widthDelta = Math.abs(window.outerWidth - window.innerWidth) > 180;
    const heightDelta = Math.abs(window.outerHeight - window.innerHeight) > 220;
    if (inspectionDetected || (import.meta.env.PROD && (widthDelta || heightDelta))) {
      try {
        console.clear();
      } catch {
        // Ignore
      }
      inspectionDetected = false;
    }
  }, 2500);

  window.addEventListener('keydown', handleKeyDown, { capture: true });
  document.addEventListener('contextmenu', handleContextMenu);

  return () => {
    window.removeEventListener('keydown', handleKeyDown, { capture: true });
    document.removeEventListener('contextmenu', handleContextMenu);
    observer.disconnect();
    window.clearInterval(consoleInterval);
  };
}
