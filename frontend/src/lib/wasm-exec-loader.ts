/**
 * Runtime loader for the Go WASM support script (wasm_exec.js).
 *
 * The only module that knows how wasm_exec.js is fetched. A module worker
 * cannot run the classic script-loading global, and evaluating a fetched
 * script string would need 'unsafe-eval' in script-src, which no deployment
 * surface grants.
 *
 * Dev server: Vite's importAnalysis rewrites every dynamic import whose
 * specifier is a runtime-computed URL to append ?import, and the transform
 * pipeline refuses module imports of public-dir assets outright — the
 * /wasm_exec.js?import request 500s and is pushed over vite's websocket to
 * the main window, which mounts a fullscreen <vite-error-overlay> that
 * intercepts all pointer input (the worker's try/catch cannot stop that
 * server-to-websocket-to-window propagation). So dev never attempts the
 * module import: it fetches the same URL plainly, which the public-dir
 * middleware serves, and imports the fetched source as a blob module. This
 * dev gate is load-bearing for CSP: no CSP applies in dev (the meta is
 * stripped in serve mode and no header is sent), but a blob import is
 * script-src-governed and would be illegal on every hardened production
 * surface, so it must never ship there.
 *
 * Production: a direct dynamic import of the asset at the given URL, whose
 * failure propagates raw. @vite-ignore keeps the bundler from resolving the
 * runtime-computed URL at build time, so the caller's BASE_URL-prefixed path
 * (inlined as /sudoku/ on Pages) survives into the built worker chunk, where
 * it is plain script-src 'self'.
 *
 * @param url Absolute-path or absolute-URL location of wasm_exec.js.
 * @returns Resolves once the module has executed and defined `Go`.
 * @throws The underlying import or fetch failure when the module cannot load.
 */
// The cause field is attached via a widened type: this repo's ES2020 lib
// predates both ErrorOptions and Error.cause. Never returns.
function throwWithCause(message: string, cause: unknown): never {
  const wrapped: Error & { cause?: unknown } = new Error(message)
  wrapped.cause = cause
  throw wrapped
}

export async function loadGoRuntime(url: string): Promise<void> {
  if (import.meta.env.DEV) {
    let response: Response
    try {
      response = await fetch(url)
    } catch (fetchError) {
      throwWithCause(`Failed to fetch wasm_exec.js: ${String(fetchError)}`, fetchError)
    }
    if (!response.ok) {
      throwWithCause(`Failed to fetch wasm_exec.js: ${response.status}`, response)
    }
    const source = await response.text()
    const blobUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    try {
      await import(/* @vite-ignore */ blobUrl)
    } catch (blobImportError) {
      throwWithCause(
        `Failed to import wasm_exec.js as a blob module: ${String(blobImportError)}`,
        blobImportError,
      )
    } finally {
      URL.revokeObjectURL(blobUrl)
    }
    return
  }
  await import(/* @vite-ignore */ url)
}
