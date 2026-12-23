import { useState, useEffect, useRef } from "react";
export default function Voice({ question, answer, enter }) {
  const [audio, play] = useState(""),
    [message, say] = useState(""),
    [busy, set] = useState(""),
    [seconds, time] = useState(0);
  const session = useRef({});
  useEffect(() => {
    const s = session.current;
    s.closed = false;
    return () => {
      s.closed = true;
      s.stop?.();
      window.speechSynthesis?.cancel();
      if (s.url) URL.revokeObjectURL(s.url);
    };
  }, []);
  async function start(dictate) {
    const s = session.current;
    set("Waiting");
    say("");
    let stream;
    try {
      if (dictate) {
        const Recognition =
          window.SpeechRecognition || window.webkitSpeechRecognition;
        if (
          !Recognition?.available ||
          (await Recognition.available({
            langs: ["en-US"],
            processLocally: true,
          })) !== "available"
        )
          throw Error();
        if (s.closed) return;
        const rec = new Recognition();
        rec.processLocally = true;
        rec.lang = "en-US";
        rec.continuous = true;
        let text = answer;
        rec.onresult = (e) => {
          for (let i = e.resultIndex; i < e.results.length; i++)
            if (e.results[i].isFinal) text += " " + e.results[i][0].transcript;
          enter(text.trim().slice(0, 4000));
        };
        rec.onerror = () =>
          say("Local dictation stopped. Type your transcript below.");
        rec.onend = () => {
          clearTimeout(s.timer);
          s.stop = null;
          set("");
        };
        rec.start();
        s.stop = () => rec.stop();
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const close = () => stream.getTracks().forEach((t) => t.stop());
        if (s.closed) return close();
        const recorder = new MediaRecorder(stream),
          parts = [];
        recorder.ondataavailable = (e) => parts.push(e.data);
        recorder.onstop = () => {
          close();
          clearTimeout(s.timer);
          s.stop = null;
          if (s.closed) return;
          if (s.url) URL.revokeObjectURL(s.url);
          s.url = URL.createObjectURL(
            new Blob(parts, { type: recorder.mimeType }),
          );
          play(s.url);
          time(Math.max(1, Math.round((Date.now() - s.start) / 1000)));
          set("");
        };
        recorder.start();
        s.stop = () => {
          if (recorder.state !== "inactive") recorder.stop();
          close();
        };
      }
      s.start = Date.now();
      set("Active");
      s.timer = setTimeout(() => s.stop?.(), 120000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      set("");
      say(
        dictate
          ? "On-device English dictation is unavailable. Type your transcript below."
          : "Recording unavailable. Check your microphone permission or type below.",
      );
    }
  }
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  return (
    <details className="item">
      <summary>Voice practice</summary>
      <p>
        Record up to two minutes on this device. Audio clears when you leave.
        Type your transcript for pace feedback. Only the submitted text enters
        practice history.
      </p>
      <div className="row">
        <button
          disabled={!!busy}
          onClick={() => {
            const voice = window.speechSynthesis
              ?.getVoices()
              .find((v) => v.localService && v.lang.startsWith("en"));
            if (!voice) return say("No local English voice available.");
            const line = new SpeechSynthesisUtterance(question);
            line.voice = voice;
            window.speechSynthesis.speak(line);
          }}
        >
          Read question
        </button>
        {busy ? (
          <button
            disabled={busy === "Waiting"}
            onClick={() => session.current.stop?.()}
          >
            {busy === "Waiting" ? "Waiting for permission" : "Stop microphone"}
          </button>
        ) : (
          <>
            <button onClick={() => start(false)}>Record answer</button>
            <button onClick={() => start(true)}>Dictate locally</button>
          </>
        )}
      </div>
      <p role="status">{message}</p>
      {audio && <audio controls src={audio} aria-label="Recorded answer" />}
      <p>
        {words} words ·{" "}
        {(answer.match(/\b(um+|uh+|erm|you know|like)\b/gi) || []).length}{" "}
        possible fillers{" "}
        {seconds > 0 && words > 0
          ? " · " +
            Math.round((words * 60) / seconds) +
            " words/min for this recording"
          : ""}
      </p>
    </details>
  );
}
