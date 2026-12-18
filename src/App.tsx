import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  calculateMd5,
  formatSize,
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
      setMessage("Выберите файл перед проверкой.");
      return;
    }

    if (isFileTooLarge(file.size)) {
      setStatus("error");
      setMessage("Файл слишком большой. Максимальный размер — 100 Мбайт.");
      return;
    }

    const normalizedExpected = normalizeHash(expectedHash);

    if (!isValidMd5(normalizedExpected)) {
      setStatus("error");
      setMessage(
        "Ожидаемая сумма MD5 должна состоять из 32 шестнадцатеричных символов."
      );
      return;
    }

    setStatus("checking");
    setMessage("Вычисление MD5...");
    setActualHash("");
    setProgress(0);

    try {
      const calculatedHash = await calculateMd5(file, (value) => {
        setProgress(value);
        setMessage(`Вычисление MD5... ${Math.round(value * 100)}%`);
      });
      const normalizedActual = normalizeHash(calculatedHash);

      setActualHash(normalizedActual);

      if (normalizedActual === normalizedExpected) {
        setStatus("valid");
        setMessage(
          "Суммы совпадают. Файл прошёл проверку целостности."
        );
      } else {
        setStatus("invalid");
        setMessage(
          "Суммы не совпадают. Возможно, файл отличается от оригинала."
        );
      }
    } catch (error) {
      console.error(error);
      setStatus("error");
      setMessage("При чтении файла произошла ошибка.");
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
        <h1>Проверка контрольной суммы MD5</h1>

        <p className="description">
          Выберите файл, введите его ожидаемую контрольную
          сумму MD5 и запустите проверку.
        </p>

        <div
          className={`dropzone${isDragging ? " dragging" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="field">
            <span>Файл</span>
            {/* Стандартная кнопка браузера подписана на языке системы,
                поэтому поле скрыто, а выбор открывается своей кнопкой. */}
            <input
              type="file"
              className="visually-hidden"
              tabIndex={-1}
              aria-hidden="true"
              ref={fileInputRef}
              onChange={handleFileChange}
            />
            <div className="file-picker">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isChecking}
              >
                Выбрать файл
              </button>
              <span className="file-name">
                {file ? file.name : "Файл не выбран"}
              </span>
            </div>
          </div>
          <p className="dropzone-hint">
            или перетащите файл в эту область
          </p>
        </div>

        {file && (
          <p className="file-info">
            Выбранный файл: <strong>{file.name}</strong>
            <br />
            Размер: {formatSize(file.size)}
          </p>
        )}

        <label className="field">
          <span>Ожидаемая контрольная сумма MD5</span>
          <input
            type="text"
            value={expectedHash}
            onChange={(event) =>
              setExpectedHash(event.target.value)
            }
            placeholder="32 шестнадцатеричных символа"
            spellCheck={false}
          />
        </label>

        <div className="actions">
          <button
            type="button"
            onClick={handleCheck}
            disabled={buttonDisabled}
          >
            {isChecking ? "Проверка..." : "Проверить файл"}
          </button>

          <button
            type="button"
            className="secondary"
            onClick={handleReset}
            disabled={isChecking}
          >
            Сбросить
          </button>
        </div>

        {isChecking && (
          <progress className="progress" value={progress} max={1} />
        )}

        {actualHash && (
          <div className="result">
            <span>Вычисленная сумма MD5:</span>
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
