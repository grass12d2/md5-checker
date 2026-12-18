import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  calculateMd5,
  isFileTooLarge,
  isValidMd5,
  normalizeHash,
} from "./md5";
import "./index.css";

type CheckStatus =
  | "idle"
  | "checking"
  | "valid"
  | "invalid"
  | "error";

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [expectedHash, setExpectedHash] = useState("");
  const [actualHash, setActualHash] = useState("");
  const [status, setStatus] = useState<CheckStatus>("idle");
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function selectFile(selectedFile: File | null) {
    setFile(selectedFile);
    setActualHash("");
    setMessage("");
    setStatus("idle");
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    selectFile(event.target.files?.[0] ?? null);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    const droppedFile = event.dataTransfer.files[0];

    if (!droppedFile || status === "checking") {
      return;
    }

    // Поле выбора файла очищается, чтобы не показывать старое имя.
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    selectFile(droppedFile);
  }

  async function handleCheck() {
    if (!file) {
      setStatus("error");
      setMessage("Select a file before checking.");
      return;
    }

    if (isFileTooLarge(file.size)) {
      setStatus("error");
      setMessage("The file is too large. The maximum size is 100 MB.");
      return;
    }

    const normalizedExpected = normalizeHash(expectedHash);

    if (!isValidMd5(normalizedExpected)) {
      setStatus("error");
      setMessage(
        "The expected MD5 value must contain 32 hexadecimal characters."
      );
      return;
    }

    setStatus("checking");
    setMessage("Calculating MD5...");
    setActualHash("");
    setProgress(0);

    try {
      const calculatedHash = await calculateMd5(file, (value) => {
        setProgress(value);
        setMessage(`Calculating MD5... ${Math.round(value * 100)}%`);
      });
      const normalizedActual = normalizeHash(calculatedHash);

      setActualHash(normalizedActual);

      if (normalizedActual === normalizedExpected) {
        setStatus("valid");
        setMessage(
          "The hashes match. The file passed the integrity check."
        );
      } else {
        setStatus("invalid");
        setMessage(
          "The hashes do not match. The file may be different."
        );
      }
    } catch (error) {
      console.error(error);
      setStatus("error");
      setMessage("An error occurred while reading the file.");
    }
  }

  function handleReset() {
    setFile(null);
    setExpectedHash("");
    setActualHash("");
    setMessage("");
    setStatus("idle");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const isChecking = status === "checking";
  const buttonDisabled = !file || !expectedHash.trim() || isChecking;

  return (
    <main className="app">
      <section className="card">
        <h1>MD5 File Checker</h1>

        <p className="description">
          Select a file, enter its expected MD5 checksum,
          and start the verification.
        </p>

        <div
          className={`dropzone${isDragging ? " dragging" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <label className="field">
            <span>File</span>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
            />
          </label>
          <p className="dropzone-hint">
            or drag and drop a file into this area
          </p>
        </div>

        {file && (
          <p className="file-info">
            Selected file: <strong>{file.name}</strong>
            <br />
            Size: {file.size} bytes
          </p>
        )}

        <label className="field">
          <span>Expected MD5 checksum</span>
          <input
            type="text"
            value={expectedHash}
            onChange={(event) =>
              setExpectedHash(event.target.value)
            }
            placeholder="32 hexadecimal characters"
            spellCheck={false}
          />
        </label>

        <div className="actions">
          <button
            type="button"
            onClick={handleCheck}
            disabled={buttonDisabled}
          >
            {isChecking ? "Checking..." : "Check file"}
          </button>

          <button
            type="button"
            className="secondary"
            onClick={handleReset}
            disabled={isChecking}
          >
            Reset
          </button>
        </div>

        {isChecking && (
          <progress className="progress" value={progress} max={1} />
        )}

        {actualHash && (
          <div className="result">
            <span>Calculated MD5:</span>
            <code>{actualHash}</code>
          </div>
        )}

        {message && (
          <p
            className={`message ${status}`}
            aria-live="polite"
          >
            {message}
          </p>
        )}
      </section>
    </main>
  );
}

export default App;
