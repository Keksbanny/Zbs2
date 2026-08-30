import express, { Request, Response } from "express";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Load comprehensive city database
let ALL_CITIES: any[] = [];
try {
  const citiesPath = path.join(process.cwd(), "astro_engine", "data", "cities.json");
  if (fs.existsSync(citiesPath)) {
    ALL_CITIES = JSON.parse(fs.readFileSync(citiesPath, "utf-8"));
  }
} catch (e) {
  console.error("Failed to load cities.json, using fallback:", e);
}

if (!ALL_CITIES.length) {
  ALL_CITIES = [
    { name: "Москва", country: "Россия", name_en: "Moscow", country_en: "Russia", lat: 55.7558, lon: 37.6173, tz: "Europe/Moscow", region: "Москва" },
    { name: "Санкт-Петербург", country: "Россия", name_en: "Saint Petersburg", country_en: "Russia", lat: 59.9343, lon: 30.3351, tz: "Europe/Moscow", region: "Ленинградская" },
    { name: "Киев", country: "Украина", name_en: "Kyiv", country_en: "Ukraine", lat: 50.4501, lon: 30.5234, tz: "Europe/Kyiv", region: "Киев" },
    { name: "Минск", country: "Беларусь", name_en: "Minsk", country_en: "Belarus", lat: 53.9006, lon: 27.5590, tz: "Europe/Minsk", region: "Минск" },
    { name: "Алматы", country: "Казахстан", name_en: "Almaty", country_en: "Kazakhstan", lat: 43.2220, lon: 76.8512, tz: "Asia/Almaty", region: "Алматинская" },
    { name: "Лондон", country: "Великобритания", name_en: "London", country_en: "United Kingdom", lat: 51.5074, lon: -0.1278, tz: "Europe/London", region: "Англия" },
  ];
}

// Helper to execute Python engine calculation
function runPythonCalculation(inputData: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const pythonProcess = spawn("python3", ["-m", "astro_engine.cli"], {
      cwd: process.cwd(),
      env: { ...process.env, PYTHONPATH: process.cwd() },
    });

    let stdoutData = "";
    let stderrData = "";

    pythonProcess.stdout.on("data", (chunk) => {
      stdoutData += chunk.toString();
    });

    pythonProcess.stderr.on("data", (chunk) => {
      stderrData += chunk.toString();
    });

    pythonProcess.on("close", (code) => {
      if (code !== 0) {
        let errObj: any;
        try {
          errObj = JSON.parse(stderrData);
        } catch {
          errObj = { message: stderrData || `Python process exited with code ${code}` };
        }
        reject(errObj);
      } else {
        try {
          const parsed = JSON.parse(stdoutData);
          resolve(parsed);
        } catch (err: any) {
          reject(new Error(`Failed to parse Python output: ${err.message}`));
        }
      }
    });

    pythonProcess.on("error", (err) => {
      reject(err);
    });

    // Write input JSON to stdin
    pythonProcess.stdin.write(JSON.stringify(inputData));
    pythonProcess.stdin.end();
  });
}

// 1. API: Calculate natal chart
app.post("/api/calculate", async (req: Request, res: Response) => {
  try {
    const inputData = req.body;
    if (!inputData.birth_date || !inputData.birth_time) {
      res.status(400).json({ error: true, message: "Не указана дата или время рождения" });
      return;
    }

    const result = await runPythonCalculation({ ...inputData, type: "natal" });
    res.json(result);
  } catch (error: any) {
    console.error("Natal calculation error:", error);
    res.status(500).json({
      error: true,
      message: error.message || "Ошибка астрономического расчёта Swiss Ephemeris",
      details: error,
    });
  }
});

// 2. API: Calculate secondary progressions
app.post("/api/progressions", async (req: Request, res: Response) => {
  try {
    const inputData = req.body;
    if (!inputData.target_date) {
      res.status(400).json({ error: true, message: "Не указана целевая дата для прогрессий" });
      return;
    }
    if (!inputData.natal_chart && (!inputData.birth_date || !inputData.birth_time)) {
      res.status(400).json({ error: true, message: "Отсутствуют исходные натальные данные" });
      return;
    }

    const result = await runPythonCalculation({ ...inputData, type: "progressions" });
    res.json(result);
  } catch (error: any) {
    console.error("Progressions calculation error:", error);
    res.status(500).json({
      error: true,
      message: error.message || "Ошибка расчёта вторичных прогрессий",
      details: error,
    });
  }
});

// 2b. API: Calculate primary / symbolic directions
app.post("/api/directions", async (req: Request, res: Response) => {
  try {
    const inputData = req.body;
    if (!inputData.target_date) {
      res.status(400).json({ error: true, message: "Не указана целевая дата для дирекций" });
      return;
    }
    if (!inputData.natal_chart && (!inputData.birth_date || !inputData.birth_time)) {
      res.status(400).json({ error: true, message: "Отсутствуют исходные натальные данные" });
      return;
    }

    const result = await runPythonCalculation({ ...inputData, type: "directions" });
    res.json(result);
  } catch (error: any) {
    console.error("Directions calculation error:", error);
    res.status(500).json({
      error: true,
      message: error.message || "Ошибка расчёта дирекций",
      details: error,
    });
  }
});

// 2c. API: Calculate real-time transits
app.post("/api/transits", async (req: Request, res: Response) => {
  try {
    const inputData = req.body;
    if (!inputData.target_date) {
      res.status(400).json({ error: true, message: "Не указана целевая дата для транзитов" });
      return;
    }
    if (!inputData.natal_chart && (!inputData.birth_date || !inputData.birth_time)) {
      res.status(400).json({ error: true, message: "Отсутствуют исходные натальные данные" });
      return;
    }

    const result = await runPythonCalculation({ ...inputData, type: "transits" });
    res.json(result);
  } catch (error: any) {
    console.error("Transits calculation error:", error);
    res.status(500).json({
      error: true,
      message: error.message || "Ошибка расчёта транзитов",
      details: error,
    });
  }
});

// 3. API: City search
app.get("/api/cities", (req: Request, res: Response) => {
  let query = (req.query.q as string || "").trim();
  try {
    query = decodeURIComponent(query).toLowerCase();
  } catch {
    query = query.toLowerCase();
  }
  if (!query) {
    res.json(ALL_CITIES.slice(0, 15));
    return;
  }

  const filtered = ALL_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(query) ||
      (c.name_en && c.name_en.toLowerCase().includes(query)) ||
      c.country.toLowerCase().includes(query) ||
      (c.country_en && c.country_en.toLowerCase().includes(query)) ||
      (c.region && c.region.toLowerCase().includes(query))
  );

  res.json(filtered.slice(0, 25));
});

// 4. API: Find timezone by lat/lon
app.post("/api/timezone", (req: Request, res: Response) => {
  const { lat, lon } = req.body;
  if (lat === undefined || lon === undefined) {
    res.status(400).json({ error: true, message: "Координаты не указаны" });
    return;
  }

  const py = spawn("python3", [
    "-c",
    `from astro_engine.time_utils import find_timezone_by_coords; import json; print(json.dumps({'tz': find_timezone_by_coords(${lat}, ${lon})}))`
  ]);

  let stdout = "";
  py.stdout.on("data", (d) => (stdout += d.toString()));
  py.on("close", (code) => {
    if (code === 0) {
      try {
        res.json(JSON.parse(stdout));
      } catch {
        res.json({ tz: "UTC" });
      }
    } else {
      res.json({ tz: "UTC" });
    }
  });
});

// 4b. API: Resolve exact historical timezone offset by date, time, and city/coordinates
app.post("/api/resolve-timezone", async (req: Request, res: Response) => {
  try {
    const { date, time, timezone_str, lat, lon } = req.body;
    const result = await runPythonCalculation({
      type: "resolve_timezone",
      birth_date: date || "2000-01-01",
      birth_time: time || "12:00:00",
      timezone_str: timezone_str || "",
      latitude: lat !== undefined ? parseFloat(lat) : undefined,
      longitude: lon !== undefined ? parseFloat(lon) : undefined,
    });
    res.json(result);
  } catch (err: any) {
    res.json({
      timezone_name: "UTC",
      utc_offset_hours: 0,
      utc_offset_formatted: "+00:00",
      is_dst: false,
      description: "UTC+00:00",
    });
  }
});

// 5. API: System info / Swiss Ephemeris status
app.get("/api/info", (req: Request, res: Response) => {
  const py = spawn("python3", ["-m", "astro_engine.cli", "--version"]);
  let stdout = "";
  py.stdout.on("data", (d) => (stdout += d.toString()));
  py.on("close", (code) => {
    if (code === 0) {
      try {
        res.json(JSON.parse(stdout));
      } catch {
        res.json({ version: "2.10", engine: "Swiss Ephemeris" });
      }
    } else {
      res.json({ version: "2.10", engine: "Swiss Ephemeris" });
    }
  });
});

// 6. API Health Check
app.get("/api/health", (req: Request, res: Response) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

async function startServer() {
  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: "0.0.0.0", port: PORT },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AstroCalc Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
