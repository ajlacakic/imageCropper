export default function PreviewPanel({ src }) {
  if (!src) return null;
  return (
    <img
      src={src}
      alt="Preview (5%)"
      style={{ maxWidth: 300, maxHeight: 300, objectFit: "contain" }}
      draggable={false}
    />
  );
}
