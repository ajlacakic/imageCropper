require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const { auth } = require("express-oauth2-jwt-bearer");
const multer = require("multer");
const sharp = require("sharp");
const pool = require("./db");

const app = express();
app.use(morgan("dev"));
app.use(cors({ origin: ["http://localhost:5173"] }));  
app.use(express.json({ limit: "10mb" }));

const checkJwt = auth({
  audience: process.env.AUTH0_AUDIENCE,                  
  issuerBaseURL: `https://${process.env.AUTH0_DOMAIN}/`, 
  tokenSigningAlg: "RS256",
});

app.use((req, _res, next) => {
  if (req.path.startsWith("/api")) {
    console.log("Incoming", req.method, req.path, "Auth:", !!req.headers.authorization);
  }
  next();
});

app.get("/api/health", async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS ok");
    res.json({
      ok: true,
      db: rows[0].ok === 1 ? "connected" : "unknown",
      env: { db: process.env.DB_NAME, port: process.env.PORT }
    });
  } catch (err) {
    res.status(500).json({ ok: false, db: "error", message: err.message });
  }
});

app.post("/api/config", checkJwt, async (req, res) => {
  try {
    const { scaleDown, logoPosition, logoImageBase64 } = req.body;
    const allowedPositions = ["top-left", "top-right", "bottom-left", "bottom-right", "center"];
    if (typeof scaleDown !== "number" || scaleDown <= 0 || scaleDown > 0.25) {
      return res.status(400).json({ error: "scaleDown must be > 0 and ≤ 0.25" });
    }
    if (!allowedPositions.includes(logoPosition)) {
      return res.status(400).json({ error: "logoPosition invalid" });
    }
    if (!logoImageBase64) {
      return res.status(400).json({ error: "logoImageBase64 is required (PNG as base64)" });
    }

    const b64 = logoImageBase64.replace(/^data:image\/png;base64,/, "");
    const logoBuffer = Buffer.from(b64, "base64");

    const [result] = await pool.query(
      "INSERT INTO configs (scale_down, logo_position, logo_image) VALUES (?, ?, ?)",
      [scaleDown, logoPosition, logoBuffer]
    );

    res.status(201).json({ id: result.insertId, scaleDown, logoPosition });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/config/:id", checkJwt, async (req, res) => {
  try {
    const { id } = req.params;
    const { scaleDown, logoPosition, logoImageBase64 } = req.body;

    const updates = [];
    const values = [];

    if (scaleDown !== undefined) {
      if (typeof scaleDown !== "number" || scaleDown <= 0 || scaleDown > 0.25) {
        return res.status(400).json({ error: "scaleDown must be > 0 and ≤ 0.25" });
      }
      updates.push("scale_down = ?");
      values.push(scaleDown);
    }

    if (logoPosition !== undefined) {
      const allowedPositions = ["top-left", "top-right", "bottom-left", "bottom-right", "center"];
      if (!allowedPositions.includes(logoPosition)) {
        return res.status(400).json({ error: "logoPosition invalid" });
      }
      updates.push("logo_position = ?");
      values.push(logoPosition);
    }

    if (logoImageBase64 !== undefined) {
      const b64 = logoImageBase64.replace(/^data:image\/png;base64,/, "");
      const logoBuffer = Buffer.from(b64, "base64");
      updates.push("logo_image = ?");
      values.push(logoBuffer);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No valid fields provided for update" });
    }

    values.push(id);

    const [result] = await pool.query(
      `UPDATE configs SET ${updates.join(", ")} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Config not found" });
    }

    res.json({ id, updated: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "image/png") return cb(new Error("Only PNG is allowed"));
    cb(null, true);
  },
  limits: { fileSize: 15 * 1024 * 1024 }
});

function parsePoints(body) {
  let pts = body.points;
  if (typeof pts === "string") {
    try { pts = JSON.parse(pts); } catch {}
  }
  if (!Array.isArray(pts) || pts.length < 3) {
    throw new Error("Provide at least 3 crop coordinates in 'points'");
  }
  const xs = pts.map(p => Number(p.x));
  const ys = pts.map(p => Number(p.y));
  if (xs.some(isNaN) || ys.some(isNaN)) throw new Error("Invalid coordinate numbers");
  const minX = Math.max(0, Math.min(...xs));
  const minY = Math.max(0, Math.min(...ys));
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  const width = Math.max(1, Math.round(maxX - minX));
  const height = Math.max(1, Math.round(maxY - minY));
  return { left: Math.round(minX), top: Math.round(minY), width, height };
}

function assertPngOr400(file, res) {
  const ok = file && (file.mimetype === "image/png" || file.originalname?.toLowerCase().endsWith(".png"));
  if (!ok) {
    res.status(400).json({ error: "Only PNG images are supported (upload under field name 'file')." });
    return false;
  }
  return true;
}

async function getLatestConfig() {
  const [rows] = await pool.query("SELECT * FROM configs ORDER BY id DESC LIMIT 1");
  if (rows.length === 0) throw new Error("No configuration found");
  return rows[0];
}

async function getConfigById(id) {
  const [rows] = await pool.query("SELECT * FROM configs WHERE id = ? LIMIT 1", [id]);
  return rows[0];
}

function computePosition(pos, cropW, cropH, logoW, logoH, margin = 10) {
  const middleX = Math.round((cropW - logoW) / 2);
  const middleY = Math.round((cropH - logoH) / 2);
  switch (pos) {
    case "top-left": return { left: margin, top: margin };
    case "top-right": return { left: cropW - logoW - margin, top: margin };
    case "bottom-left": return { left: margin, top: cropH - logoH - margin };
    case "bottom-right": return { left: cropW - logoW - margin, top: cropH - logoH - margin };
    case "center": default: return { left: middleX, top: middleY };
  }
}

app.post("/api/image/preview",
  checkJwt,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "PNG file is required (field name 'file')" });
      const bbox = parsePoints(req.body);
      if (bbox.width < 5 || bbox.height < 5) {
        return res.status(400).json({ error: "Crop area too small. Please select a larger region." });
      }

      const img = sharp(req.file.buffer);
      const meta = await img.metadata();
      const left = Math.max(0, Math.min(bbox.left, (meta.width || 0) - 1));
      const top = Math.max(0, Math.min(bbox.top, (meta.height || 0) - 1));
      const width = Math.min(bbox.width, (meta.width || 0) - left);
      const height = Math.min(bbox.height, (meta.height || 0) - top);

      const preview = await img.extract({ left, top, width, height })
        .resize({ width: Math.max(1, Math.round(width * 0.05)) })
        .png()
        .toBuffer();

      res.type("image/png").send(preview);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
);

app.post("/api/image/generate",
  checkJwt,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!assertPngOr400(req.file, res)) return;
      const bbox = parsePoints(req.body);
      if (bbox.width < 5 || bbox.height < 5) {
        return res.status(400).json({ error: "Crop area too small. Please select a larger region." });
      }

      const base = sharp(req.file.buffer, { failOn: "none" });
      const meta = await base.metadata();
      const imgW = meta.width || 0;
      const imgH = meta.height || 0;

      const left = Math.max(0, Math.min(bbox.left, imgW - 1));
      const top = Math.max(0, Math.min(bbox.top, imgH - 1));
      const width = Math.max(1, Math.min(bbox.width, imgW - left));
      const height = Math.max(1, Math.min(bbox.height, imgH - top));

      let cropped = base.extract({ left, top, width, height });

      const cfgId = req.body.configId ? Number(req.body.configId) : null;
      let cfg = null;
      try { cfg = cfgId ? await getConfigById(cfgId) : await getLatestConfig(); } catch { cfg = null; }

      const hasLogo = cfg && cfg.logo_image;
      const scaleDown = cfg ? Number(cfg.scale_down) : 0;
      const logoPos = cfg ? cfg.logo_position : "bottom-right";

      if (hasLogo && scaleDown > 0) {
        const targetLogoW = Math.max(1, Math.floor(Math.min(width, width * scaleDown)));
        const logoSharp = sharp(cfg.logo_image).png();
        const logoBufW = await logoSharp.resize({ width: targetLogoW, withoutEnlargement: true }).toBuffer();
        const lMetaW = await sharp(logoBufW).metadata();
        const fitsByHeight = (lMetaW.height || 0) <= height;
        const logoBuf = fitsByHeight
          ? logoBufW
          : await sharp(logoBufW).resize({ height: Math.max(1, height - 20), withoutEnlargement: true }).toBuffer();

        const lMeta = await sharp(logoBuf).metadata();
        const { left: lx, top: ly } = computePosition(
          logoPos, width, height, lMeta.width || targetLogoW, lMeta.height || Math.round(targetLogoW), 10
        );

        const final = await cropped.png().composite([{ input: logoBuf, left: Math.max(0, lx), top: Math.max(0, ly) }]).toBuffer();
        res.type("image/png").send(final);
        return;
      }

      const out = await cropped.png().toBuffer();
      res.type("image/png").send(out);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
);

app.use((err, req, res, _next) => {
  let status = err.status || err.statusCode || 500;
  if (err.name === "InvalidRequestError" || err.code === "invalid_token") {
    status = 401;
  }

  if (err.headers && typeof err.headers === "object") {
    for (const [k, v] of Object.entries(err.headers)) res.setHeader(k, v);
  }

  console.error("AUTH ERROR:", { name: err.name, message: err.message });
  return res.status(status).json({
    error: err.message || "Unauthorized",
    name: err.name || "Error",
    status,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
