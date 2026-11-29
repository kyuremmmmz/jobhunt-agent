type ErrorBody = {
  error?: unknown;
};

/** True when a chat send failed because the route answered 404 (thread deleted elsewhere); useChat's error message is the response body. */
export function isThreadGoneError(error: Error): boolean {
  try {
    const body: ErrorBody = JSON.parse(error.message);
    return body.error === 'Not found';
  } catch {
    return false;
  }
}
