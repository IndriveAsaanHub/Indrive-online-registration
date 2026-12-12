export interface VipWebhookPayload {
  id: string;
  token: string;
  name: string;
  phone: string;
  vehicle: string;
  service: string;
  serviceLabel: string;
  status: string;
  source: string;
  createdAt: string;
}

export const VIP_WEBHOOK_ALLOWED_REGEX =
  /^https:\/\/(script\.google\.com|docs\.google\.com|hooks\.zapier\.com|hook\.[a-z0-9-]+\.make\.com)\/.+/;

export function isGoogleFormUrl(raw: string): boolean {
  const clean = raw.trim();
  return /^https:\/\/docs\.google\.com\/forms\/.+/.test(clean);
}

export function normalizeVipWebhookInput(raw: string): string {
  const clean = raw.replace(/[\r\n]+/g, '').trim();
  if (!clean) return '';
  if (!isGoogleFormUrl(clean)) {
    return clean.slice(0, 800);
  }
  try {
    const parsed = new URL(clean);
    parsed.pathname = parsed.pathname.replace(/\/(viewform|edit)\/?$/i, '/formResponse');
    parsed.searchParams.delete('usp');
    const keptEntries: string[] = [];
    let idx = 0;
    parsed.searchParams.forEach((val, key) => {
      if (key.startsWith('entry.')) {
        idx += 1;
        const shortHint = val.trim().slice(0, 12) || String(idx);
        keptEntries.push(`${encodeURIComponent(key)}=${encodeURIComponent(shortHint)}`);
      }
    });
    const base = `${parsed.origin}${parsed.pathname}`;
    const result = keptEntries.length > 0 ? `${base}?${keptEntries.join('&')}` : base;
    return result.slice(0, 800);
  } catch {
    return clean.slice(0, 800);
  }
}

export function buildGoogleFormPostData(
  rawFormUrl: string,
  payload: VipWebhookPayload
): { targetUrl: string; body: URLSearchParams } | null {
  try {
    const parsed = new URL(rawFormUrl.trim());
    parsed.pathname = parsed.pathname.replace(/\/(viewform|edit)\/?$/i, '/formResponse');
    const targetUrl = `${parsed.origin}${parsed.pathname}`;

    const entryKeys: Array<[string, string]> = [];
    parsed.searchParams.forEach((val, key) => {
      if (key.startsWith('entry.')) {
        entryKeys.push([key, val.trim().toLowerCase()]);
      }
    });

    if (entryKeys.length === 0) {
      return null;
    }

    const body = new URLSearchParams();
    const combinedDetails = `${payload.vehicle} — ${payload.serviceLabel}`;
    const defaultsByCount = (total: number, index: number): string => {
      if (total <= 1) {
        return `${payload.token} | ${payload.name} | ${payload.phone} | ${combinedDetails}`;
      }
      if (total === 2) {
        return index === 0
          ? `${payload.name} (${payload.token})`
          : `${payload.phone} · ${combinedDetails}`;
      }
      if (total === 3) {
        return [payload.name, payload.phone, `${combinedDetails} (${payload.token})`][index] || '';
      }
      if (total === 4) {
        return [payload.token, payload.name, payload.phone, combinedDetails][index] || '';
      }
      if (total === 5) {
        return (
          [payload.token, payload.name, payload.phone, payload.vehicle, payload.serviceLabel][
            index
          ] || ''
        );
      }
      return (
        [
          payload.token,
          payload.name,
          payload.phone,
          payload.vehicle,
          payload.serviceLabel,
          payload.status,
        ][index] || payload.createdAt
      );
    };

    entryKeys.forEach(([key, hint], index) => {
      let value = '';
      if (/(token|code|id)/.test(hint)) {
        value = payload.token;
      } else if (/(name|naam)/.test(hint)) {
        value = payload.name;
      } else if (/(phone|mobile|num|wa|cell)/.test(hint)) {
        value = payload.phone;
      } else if (/(detail|info|summary|all)/.test(hint)) {
        value = combinedDetails;
      } else if (/(vehicle|gari|bike|car|rick)/.test(hint)) {
        value = payload.vehicle;
      } else if (/(service|kaam|work)/.test(hint)) {
        value = payload.serviceLabel;
      } else if (/(status|state)/.test(hint)) {
        value = payload.status;
      } else {
        value = defaultsByCount(entryKeys.length, index);
      }
      body.set(key, value);
    });

    return { targetUrl, body };
  } catch {
    return null;
  }
}

export async function dispatchVipToSheetWebhook(
  webhookUrl: string,
  payload: VipWebhookPayload
): Promise<boolean> {
  const cleanUrl = webhookUrl.trim();
  if (!cleanUrl || !VIP_WEBHOOK_ALLOWED_REGEX.test(cleanUrl)) {
    return false;
  }

  if (isGoogleFormUrl(cleanUrl)) {
    const formPost = buildGoogleFormPostData(cleanUrl, payload);
    if (!formPost) {
      return false;
    }
    await fetch(formPost.targetUrl, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: formPost.body.toString(),
    });
    return true;
  }

  await fetch(cleanUrl, {
    method: 'POST',
    mode: 'no-cors',
    keepalive: true,
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  return true;
}
