import "../App.css";

export default function Controls({
  canAct,
  loadingPreview,
  loadingGenerate,
  error,
  onPreview,
  onGenerate,
  onChangeImage,
}) {
  return (
    <div className="controls">
      <div className="controls__buttons">
        <button
          className="btn btn--primary"
          onClick={onPreview}
          disabled={!canAct || loadingPreview}
        >
          {loadingPreview ? "Previewing…" : "Preview (5%)"}
        </button>

        <button
          className="btn btn--accent"
          onClick={onGenerate}
          disabled={!canAct || loadingGenerate}
        >
          {loadingGenerate ? "Generating…" : "Generate"}
        </button>

        <button className="btn btn--outline" onClick={onChangeImage}>
          Change image
        </button>
      </div>

      {error && <div className="controls__error">{error}</div>}
    </div>
  );
}
