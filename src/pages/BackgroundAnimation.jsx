import { useEffect, useRef } from "react";

export default function BackgroundAnimation() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animFrame;

    let W = (canvas.width = window.innerWidth);
    let H = (canvas.height = window.innerHeight);

    let CONNECT = Math.max(W, H) * 0.18;

    const onResize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      CONNECT = Math.max(W, H) * 0.18;
    };
    window.addEventListener("resize", onResize);

    /* ── Parçacıklar ── */
    const N = 180;
    const spread = Math.max(W, H) * 1.4;
    const particles = Array.from({ length: N }, () => ({
      x: (Math.random() - 0.5) * spread,
      y: (Math.random() - 0.5) * spread,
      z: (Math.random() - 0.5) * spread,
    }));

    let angleX = 0;
    let angleY = 0;

    /* ── Yardımcı fonksiyonlar ── */
    const rotY = (x, z, a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return { x: x * c - z * s, z: x * s + z * c };
    };
    const rotX = (y, z, a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return { y: y * c - z * s, z: y * s + z * c };
    };
    const project = (x, y, z) => {
      const fov = Math.max(W, H) * 0.9;
      const sc = fov / (fov + z + fov * 0.5);
      return { sx: x * sc + W / 2, sy: y * sc + H / 2, sc };
    };

    /* ── Çizim döngüsü ── */
    const draw = () => {
      ctx.clearRect(0, 0, W, H);

      angleY += 0.0014;
      angleX += 0.0007;

      const pts = particles.map(({ x, y, z }) => {
        const ry = rotY(x, z, angleY);
        const rx = rotX(y, ry.z, angleX);
        return project(ry.x, rx.y, rx.z);
      });

      /* Bağlantı çizgileri */
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const a = pts[i], b = pts[j];
          const dx = a.sx - b.sx, dy = a.sy - b.sy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECT) {
            const alpha = (1 - dist / CONNECT) * 0.45;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.strokeStyle = `rgba(59,130,246,${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      /* Noktalar */
      for (const { sx, sy, sc } of pts) {
        const r = Math.max(0.5, sc * 2.5);
        const alpha = 0.45 + sc * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(96,165,250,${alpha})`;
        ctx.fill();
      }

      animFrame = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
        opacity: 1,
      }}
    />
  );
}
