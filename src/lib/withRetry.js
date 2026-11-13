// Ek network blip par page dead-end na ho — sirf read calls ke liye ek chhota retry.
export async function withRetry(fn, wait = 900) {
  try {
    return await fn();
  } catch (first) {
    await new Promise((resolve) => setTimeout(resolve, wait));
    try {
      return await fn();
    } catch (second) {
      throw second || first;
    }
  }
}