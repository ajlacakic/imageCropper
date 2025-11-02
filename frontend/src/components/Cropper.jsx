import { useEffect, useRef, useState } from "react";

const MIN_BOX_PX = 2; 

export default function Cropper({ src, onChange }) {
  const stageRef = useRef(null);
  const imgRef   = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [start, setStart] = useState(null);
  const [end, setEnd]     = useState(null);

  const toImageCoords = (clientX, clientY) => {
    const img = imgRef.current;
    if (!img) return { x: 0, y: 0 };
    const rect = img.getBoundingClientRect();
    const x = Math.max(0, Math.min((clientX - rect.left) * (img.naturalWidth  / rect.width),  img.naturalWidth));
    const y = Math.max(0, Math.min((clientY - rect.top)  * (img.naturalHeight / rect.height), img.naturalHeight));
    return { x: Math.round(x), y: Math.round(y) };
  };

  const pointFromEvent = (e) => {
    if (e.touches?.[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  };

  const clickInsideImage = (clientX, clientY) => {
    const rect = imgRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  };

  const begin = (e) => {
    if (!src) return;
    const { x: cx, y: cy } = pointFromEvent(e);
    if (!clickInsideImage(cx, cy)) return;            
    e.preventDefault();
    setIsDragging(true);
    const p = toImageCoords(cx, cy);
    setStart(p);
    setEnd(p);
  };
  const move = (e) => {
    if (!isDragging) return;
    const { x: cx, y: cy } = pointFromEvent(e);
    setEnd(toImageCoords(cx, cy));
  };
  const endDrag = () => setIsDragging(false);

  useEffect(() => {
    if (!start || !end || !onChange) return;
    const minX = Math.min(start.x, end.x), minY = Math.min(start.y, end.y);
    const maxX = Math.max(start.x, end.x), maxY = Math.max(start.y, end.y);
    const w = maxX - minX, h = maxY - minY;
    if (w >= MIN_BOX_PX && h >= MIN_BOX_PX) {
      onChange([
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
      ]);
    }
  }, [start, end, onChange]);

  const boxStyle = (() => {
    const img = imgRef.current, stage = stageRef.current;
    if (!img || !stage || !start || !end) return { display: "none" };

    const imgRect   = img.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const scaleX = imgRect.width  / img.naturalWidth;
    const scaleY = imgRect.height / img.naturalHeight;

    const leftImg   = Math.min(start.x, end.x);
    const topImg    = Math.min(start.y, end.y);
    const widthImg  = Math.abs(end.x - start.x);
    const heightImg = Math.abs(end.y - start.y);

    return {
      display: "block",
      left:   (imgRect.left - stageRect.left) + leftImg * scaleX,
      top:    (imgRect.top  - stageRect.top)  + topImg  * scaleY,
      width:  Math.max(1, widthImg  * scaleX),
      height: Math.max(1, heightImg * scaleY),
    };
  })();

  return (
    <div className="cropper">
      {src ? (
        <div
          ref={stageRef}
          className="cropper__stage"
          onMouseDown={begin}
          onMouseMove={move}
          onMouseUp={endDrag}
          onMouseLeave={() => isDragging && endDrag()}
          onTouchStart={begin}
          onTouchMove={move}
          onTouchEnd={endDrag}
        >
          <img ref={imgRef} src={src} alt="To crop" className="cropper__img" draggable={false} />
          <div className="cropper__box" style={boxStyle} />
        </div>
      ) : (
        <div className="cropper__placeholder">Upload an image to start cropping</div>
      )}
    </div>
  );
}
