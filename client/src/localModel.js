// Create the worker only after the user accepts the model download.
export function generateLocal(workerRef, payload, instruction, signal, report) {
  signal.throwIfAborted();
  const worker = (workerRef.current ??= new Worker(
    new URL("./device.worker.js", import.meta.url),
    { type: "module" },
  ));
  return new Promise((resolve, reject) => {
    const finish = (answer, loadFailed = false) => {
      signal.removeEventListener("abort", cancel);
      worker.onmessage = null;
      worker.onerror = null;
      if (answer) return resolve(answer);
      worker.terminate();
      workerRef.current = null;
      reject(
        Error(
          loadFailed
            ? "Free local AI could not load. Close all CareerLens tabs and reopen the site online to get the latest version. Your prompt was not sent."
            : "Free local AI could not finish. Check WebGPU, storage, network or try a shorter prompt. Nothing was sent to OpenRouter.",
        ),
      );
    };
    const cancel = () => finish();
    signal.addEventListener("abort", cancel, { once: true });
    worker.onerror = () => finish(null, true);
    worker.onmessage = ({ data }) =>
      data.status ? report(data.status) : finish(data.answer);
    worker.postMessage({ ...payload, instruction });
  });
}
