type HttpErrorFields = {
  responseBody?: unknown;
};

type CodeBody = {
  code?: unknown;
};

function codeFromBody(body: string): string {
  try {
    const parsed: CodeBody = JSON.parse(body);
    return typeof parsed.code === 'string' ? parsed.code : '';
  } catch {
    return '';
  }
}

/**
 * The code behind a useChat error. A non-2xx `/api/chat` response arrives as an error carrying the
 * JSON body (`{ code }`); a stream `error` part arrives as an Error whose message is the code itself.
 */
export function readChatErrorCode(error: Error): string {
  const { responseBody } = error as HttpErrorFields;
  if (typeof responseBody === 'string') return codeFromBody(responseBody);
  return error.message;
}
