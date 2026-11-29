import { execFile, spawn } from "child_process";

const UNOROUTER_API_KEY = process.env.UNOROUTER_API_KEY || "sk-UE7RO864vd28guRe8sGAp3W6HfsiZgG3ktSNwlZHrNH9k21C";
const UNOROUTER_ENDPOINT = process.env.UNOROUTER_ENDPOINT || "https://api.unorouter.com/v1/chat/completions";
export const UNOROUTER_MODEL = process.env.UNOROUTER_MODEL || "k2-horizon:free";

const CURL_BIN = process.platform === "win32" ? "curl.exe" : "curl";

export interface UnorouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * Fallback to curl if native fetch has TLS or environment issues
 */
function curlPost(payloadString: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      CURL_BIN,
      [
        "-s",
        "--tlsv1.2",
        "--retry", "2",
        "-X", "POST",
        UNOROUTER_ENDPOINT,
        "-H", "Content-Type: application/json",
        "-H", `Authorization: Bearer ${UNOROUTER_API_KEY}`,
        "-A", "curl/8.13.0",
        "-d", "@-",
      ],
      { timeout: 60000, maxBuffer: 10 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          console.error("[Unorouter curlPost Error]:", err, "stderr:", stderr);
          return reject(err);
        }
        resolve(stdout);
      }
    );

    child.stdin?.write(payloadString);
    child.stdin?.end();
  });
}

/**
 * Call Unorouter with a specific model
 */
async function callUnorouterWithModel(
  model: string,
  messages: UnorouterMessage[],
  options: { temperature?: number; max_tokens?: number } = {}
): Promise<string> {
  const payload = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.max_tokens ?? 2048,
  };

  const payloadString = JSON.stringify(payload);
  let responseText = "";

  // Attempt 1: Standard fetch with Cloudflare-friendly headers and 60s timeout
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    const res = await fetch(UNOROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${UNOROUTER_API_KEY}`,
        "User-Agent": "curl/8.13.0",
        Connection: "close",
      },
      body: payloadString,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    responseText = await res.text();
  } catch (fetchErr: any) {
    console.warn(`[Unorouter:${model}] Fetch error, attempting curl transport...`, fetchErr?.message, fetchErr?.cause);
    try {
      responseText = await curlPost(payloadString);
    } catch (curlErr: any) {
      throw new Error(`Unorouter connection failed: ${curlErr?.message || fetchErr?.message || fetchErr}`);
    }
  }

  if (!responseText) {
    throw new Error("Empty response received from Unorouter");
  }

  let json: any;
  try {
    json = JSON.parse(responseText);
  } catch {
    throw new Error(`Invalid JSON response from Unorouter: ${responseText.slice(0, 150)}`);
  }

  if (json.error) {
    const errMessage = json.error.message || json.error.code || JSON.stringify(json.error);
    throw new Error(`Unorouter API error: ${errMessage}`);
  }

  const content = json.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No message content in Unorouter response choices");
  }

  return content;
}

/**
 * Call Unorouter with primary model and automatic fallback to secondary model
 */
export async function callUnorouter(
  messages: UnorouterMessage[],
  options: { temperature?: number; max_tokens?: number } = {}
): Promise<string> {
  const models = [UNOROUTER_MODEL];
  if (UNOROUTER_MODEL !== "deepseek-v4.1-flash:free") {
    models.push("deepseek-v4.1-flash:free");
  }

  let lastError: any = null;
  for (const model of models) {
    try {
      console.log(`[Unorouter] Attempting generation with model: ${model}`);
      return await callUnorouterWithModel(model, messages, options);
    } catch (err: any) {
      console.warn(`[Unorouter] Generation with ${model} failed:`, err?.message || err);
      lastError = err;
    }
  }
  throw lastError || new Error("All Unorouter models failed");
}

/**
 * Stream responses from Unorouter for a specific model
 */
async function* streamUnorouterWithModel(
  model: string,
  messages: UnorouterMessage[],
  options: { temperature?: number; max_tokens?: number } = {}
): AsyncGenerator<string> {
  const payload = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.max_tokens ?? 2048,
    stream: true,
  };

  const payloadString = JSON.stringify(payload);
  let streamSuccess = false;

  // Try fetch streaming first
  try {
    const res = await fetch(UNOROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${UNOROUTER_API_KEY}`,
        "User-Agent": "curl/8.13.0",
        Connection: "close",
      },
      body: payloadString,
    });

    if (res.ok && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(":")) continue;
          if (trimmed === "data: [DONE]") return;

          if (trimmed.startsWith("data: ")) {
            try {
              const data = JSON.parse(trimmed.slice(6));
              const token = data.choices?.[0]?.delta?.content;
              if (token) {
                streamSuccess = true;
                yield token;
              }
            } catch {
              // Ignore partial JSON chunks
            }
          }
        }
      }

      if (streamSuccess) {
        return;
      }
    }
  } catch (err) {
    console.warn(`[Unorouter:${model}] Stream fetch error, falling back to curl stream...`, err);
  }

  // Fallback curl streaming
  yield* streamCurl(payloadString);
}

/**
 * Stream responses from Unorouter with primary model and automatic fallback
 */
export async function* streamUnorouter(
  messages: UnorouterMessage[],
  options: { temperature?: number; max_tokens?: number } = {}
): AsyncGenerator<string> {
  const models = [UNOROUTER_MODEL];
  if (UNOROUTER_MODEL !== "deepseek-v4.1-flash:free") {
    models.push("deepseek-v4.1-flash:free");
  }

  let lastError: any = null;
  for (const model of models) {
    let hasYielded = false;
    try {
      console.log(`[Unorouter] Streaming with model: ${model}`);
      for await (const token of streamUnorouterWithModel(model, messages, options)) {
        hasYielded = true;
        yield token;
      }
      return;
    } catch (err: any) {
      console.warn(`[Unorouter] Stream with ${model} failed:`, err?.message || err);
      lastError = err;
      if (hasYielded) {
        throw err;
      }
    }
  }
  throw lastError || new Error("All Unorouter streaming models failed");
}

function streamCurl(payloadString: string): AsyncGenerator<string> {
  let finished = false;
  let error: any = null;
  const chunkQueue: string[] = [];
  let resolveNext: (() => void) | null = null;

  const child = spawn(CURL_BIN, [
    "-s",
    "-N",
    "--tlsv1.2",
    "--retry", "2",
    "-X", "POST",
    UNOROUTER_ENDPOINT,
    "-H", "Content-Type: application/json",
    "-H", `Authorization: Bearer ${UNOROUTER_API_KEY}`,
    "-A", "curl/8.13.0",
    "-d", "@-",
  ]);

  let buffer = "";

  child.stdout.on("data", (data: Buffer) => {
    buffer += data.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith(":")) continue;
      if (trimmed === "data: [DONE]") {
        finished = true;
        resolveNext?.();
        return;
      }

      if (trimmed.startsWith("data: ")) {
        try {
          const json = JSON.parse(trimmed.slice(6));
          const token = json.choices?.[0]?.delta?.content;
          if (token) {
            chunkQueue.push(token);
            resolveNext?.();
          }
        } catch {
          // ignore
        }
      } else if (trimmed.startsWith("{") && trimmed.includes('"error"')) {
        try {
          const json = JSON.parse(trimmed);
          if (json.error) {
            error = new Error(json.error.message || "Unorouter stream error");
            resolveNext?.();
          }
        } catch {
          // ignore
        }
      }
    }
  });

  child.stderr.on("data", () => {});

  child.on("close", () => {
    finished = true;
    resolveNext?.();
  });

  child.on("error", (err) => {
    error = err;
    finished = true;
    resolveNext?.();
  });

  child.stdin.write(payloadString);
  child.stdin.end();

  return (async function* () {
    while (true) {
      if (error) {
        throw error;
      }
      if (chunkQueue.length > 0) {
        yield chunkQueue.shift()!;
      } else if (finished) {
        break;
      } else {
        await new Promise<void>((r) => {
          resolveNext = r;
        });
        resolveNext = null;
      }
    }
  })();
}
