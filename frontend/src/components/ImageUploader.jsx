import { useRef, useState } from "react";

const MAX_BYTES = 15 * 1024 * 1024;

export default function ImageUploader({ onSelect }) {
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const isPng = (file) => {
    const nameOk = file?.name?.toLowerCase()?.endsWith(".png");
    const typeOk = file?.type === "image/png" || file?.type === "image/x-png" || file?.type?.startsWith("image/png");
    return nameOk && typeOk;
  };

  const handleFile = (file) => {
    setError("");
    if (!file) return;

    if (!isPng(file)) {
      setError("Please select a PNG (.png).");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("File too large (max 15 MB).");
      return;
    }

    const url = URL.createObjectURL(file);
    onSelect?.(file, url);
  };

  return (
    <div className="uploader">
      <div
        className="uploader__dropzone"
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files?.[0]);
          if (inputRef.current) inputRef.current.value = "";
        }}
        onDragOver={(e) => e.preventDefault()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
      >
        <div className="uploader__content">
          <div className="uploader__icon">📄</div>
          <div className="uploader__text">
            <strong>Click to upload</strong> or drag & drop a PNG
            <div className="uploader__sub">Max size 15 MB</div>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png"
          className="uploader__input"
          aria-label="Upload PNG"
          onChange={(e) => {
            const file = e.target.files?.[0];
            handleFile(file);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p className="uploader__error">{error}</p>}
    </div>
  );
}
