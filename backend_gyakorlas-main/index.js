import express from "express";
import mysql from "mysql2/promise";

const app = express();
const port = 3000;

app.use(express.json());

const connection = await mysql.createConnection({
  host: "localhost",
  user: "root",
  database: "energy_drinks",
});

app.get("/", (req, res) => {
  res.send("Működik a szerver");
});

app.post("/energy-drinks", async (req, res) => {
  try {
    const { name, brand, caffeine, sugar_free } = req.body;

    const errors = {};

    if (!name) errors.name = "A 'name' mező megadása kötelező.";
    if (!brand) errors.brand = "A 'brand' mező megadása kötelező.";
    if (caffeine === undefined) errors.caffeine = "A 'caffeine' mező megadása kötelező.";
    else if (typeof caffeine !== "number") errors.caffeine = "A 'caffeine' mezőnek szám típusúnak kell lennie.";
    if (sugar_free !== undefined && typeof sugar_free !== "boolean")
      errors.sugar_free = "A 'sugar_free' mező csak true vagy false lehet.";

    if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

    const [result] = await connection.query(
      `INSERT INTO energy_drinks 
       (name, brand, caffeine, sugar_free, created_at, updated_at) 
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [name, brand, caffeine, sugar_free ?? false]
    );

    res.status(201).json({ message: "Energiaital sikeresen hozzáadva", drinkId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Szerverhiba történt az energiaital mentése közben" });
  }
});

app.get("/energy-drinks", async (req, res) => {
  try {
    const [results] = await connection.query(
      "SELECT id, name, brand, caffeine, sugar_free, created_at, updated_at FROM energy_drinks"
    );
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Szerverhiba történt az energiaitalok lekérdezése közben" });
  }
});

app.delete("/energy-drinks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await connection.query("DELETE FROM energy_drinks WHERE id = ?", [id]);

    if (result.affectedRows === 0) return res.status(404).json({ error: "Energiaital nem található." });

    res.json({ message: "Energiaital sikeresen törölve" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Törlési hiba" });
  }
});

app.put("/energy-drinks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, brand, caffeine, sugar_free } = req.body;

    if (!name || !brand || caffeine === undefined || typeof caffeine !== "number" || sugar_free === undefined || typeof sugar_free !== "boolean") {
      return res.status(400).json({ error: "Hiányzó vagy hibás mezők" });
    }

    const [result] = await connection.query(
      `UPDATE energy_drinks 
       SET name = ?, brand = ?, caffeine = ?, sugar_free = ?, updated_at = NOW() 
       WHERE id = ?`,
      [name, brand, caffeine, sugar_free, id]
    );

    if (result.affectedRows === 0) return res.status(404).json({ error: "Energiaital nem található." });

    res.json({ message: "Energiaital sikeresen frissítve" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Szerverhiba történt az energiaital módosítása közben" });
  }
});

app.listen(port, () => {
  console.log(`A szerver működik a ${port} porton.`);
});
