/**
 * Termux / llama.cpp bridge
 * Strict request → response contract. Termux does nothing else.
 * Compatible with llama.cpp's /completion endpoint and standard /generate.
 */

export interface AIResponse {
  text: string;
  isAction: boolean;
  action?: string;
  actionParams?: Record<string, string>;
}

const ACTION_KEYWORDS = [
  'move forward',
  'move backward',
  'move back',
  'turn left',
  'turn right',
  'stop',
  'halt',
  'buzz',
  'beep',
  'led on',
  'led off',
  'spin',
  'rotate',
  'follow',
];

function classifyResponse(text: string): { isAction: boolean; action?: string } {
  const lower = text.toLowerCase();
  const action = ACTION_KEYWORDS.find(kw => lower.includes(kw));
  return { isAction: !!action, action };
}

export async function sendToAI(
  message: string,
  baseUrl: string,
  signal?: AbortSignal,
): Promise<AIResponse> {
  // Try llama.cpp /completion endpoint first
  const body = JSON.stringify({
    prompt: `You are ARIN, an autonomous robot AI assistant. Respond concisely. User: ${message}\nARIN:`,
    n_predict: 200,
    stop: ['\nUser:', '\nARIN:'],
    temperature: 0.7,
  });

  const res = await fetch(`${baseUrl}/completion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal,
  });

  if (!res.ok) throw new Error(`AI server responded with ${res.status}`);

  const data = (await res.json()) as { content?: string; response?: string; text?: string };
  const text = (data.content ?? data.response ?? data.text ?? '').trim();
  const { isAction, action } = classifyResponse(text);

  return { text, isAction, action };
}

/** Send a command string directly to the Arduino via the Termux bridge */
export async function sendArduinoCommand(
  command: string,
  baseUrl: string,
  signal?: AbortSignal,
): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/arduino`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command }),
      signal,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function checkConnection(url: string): Promise<boolean> {
  try {
    const res = await fetch(`${url}/health`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
