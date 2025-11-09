// client/canvas.js
export function makeCanvas(canvasEl) {
  const ctx = canvasEl.getContext('2d');
  const dpr = window.devicePixelRatio || 1;

  function resize() {
    const rect = canvasEl.getBoundingClientRect();
    canvasEl.width = Math.floor(rect.width * dpr);
    canvasEl.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }

  function clear() { ctx.clearRect(0,0,canvasEl.width/dpr,canvasEl.height/dpr); }

  function drawStroke(op) {
    if (!op || !op.points || op.points.length===0) return;
    ctx.save();
    ctx.lineJoin='round'; ctx.lineCap='round';
    if (op.type === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = op.color || '#000';
    }
    ctx.lineWidth = op.width || 4;
    ctx.beginPath();
    const p0 = op.points[0];
    ctx.moveTo(p0.x, p0.y);
    for (let i=1;i<op.points.length;i++) ctx.lineTo(op.points[i].x, op.points[i].y);
    ctx.stroke();
    ctx.restore();
  }

  function redrawAll(ops) {
    clear();
    ops.forEach(drawStroke);
  }

  return { resize, drawStroke, redrawAll, clear, canvasEl };
}