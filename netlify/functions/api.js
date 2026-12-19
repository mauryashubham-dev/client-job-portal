const FORWARDED_HEADERS = ['accept', 'authorization', 'content-type'];

export async function handler(event) {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    return {
      statusCode: 500,
      body: 'BACKEND_URL is not configured',
    };
  }

  const method = (event.httpMethod || 'GET').toUpperCase();
  const url = `${backendUrl}${event.path}`;

  const headers = new Headers();

  for (const [key, value] of Object.entries(event.headers || {})) {
    const lowerKey = key.toLowerCase();

    if (value && FORWARDED_HEADERS.includes(lowerKey)) {
      headers.set(lowerKey, value);
    }
  }

  if (!headers.has('accept')) {
    headers.set('accept', 'application/json');
  }

  const requestInit = {
    method,
    headers,
  };

  if (method !== 'GET' && method !== 'HEAD' && event.body != null) {
    requestInit.body = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64')
      : event.body;
  }

  const response = await fetch(url, requestInit);
  const pdf = response.headers.get("content-type")?.includes("application/pdf");
  const data = pdf ? Buffer.from(await response.arrayBuffer()).toString("base64") : await response.text();

  return {
    statusCode: response.status,
    body: data,
    isBase64Encoded: !!pdf,
    headers: {
      "Cache-Control": "no-store",
      'Content-Type': response.headers.get('content-type') || 'application/json',
    },
  };
}
