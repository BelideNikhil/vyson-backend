import express from "express";
import dbPool from "./db.js";
import { generateAlphanumeric } from "./utils.js";

const app = express();
const port = 3000;

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

// app.use(express.json()); // Parses JSON payloads
app.get("/", async (req, res) => {
  try {
    const { rows } = await dbPool.query("SELECT * FROM urls");
    res.status(200).json({ message: "Success", rows });
  } catch (error) {
    console.log("error", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

const urlArrGenerator = (batchSize, currentBatchCount) => {
  let orgArr = [];
  let shortendArr = [];
  for (let i = 0; i < batchSize; i++) {
    const urlIndex = batchSize * currentBatchCount + i;
    orgArr.push(`https://example.com/random/${urlIndex}`);
    let tempCode = generateAlphanumeric(5);
    while (shortendArr.includes(tempCode)) {
      tempCode = generateAlphanumeric(5);
    }
    shortendArr.push(tempCode);
  }
  return { orgArr, shortendArr };
};

const insertionHandler = async () => {
  const targetCount = 1000;
  const batchSize = 100;
  let totalInserted = 0;
  let batchIndex = 0; // tells the while loop count

  const insertQuery = `INSERT INTO URLS (original_url,shortend_url)
      SELECT * FROm unnest($1::text[],$2::text[])
      ON CONFLICT (shortend_url) DO NOTHING`;

  try {
    while (totalInserted < targetCount) {
      const { orgArr, shortendArr } = urlArrGenerator(batchSize, batchIndex);
      const result = await dbPool.query(insertQuery, [orgArr, shortendArr]);
      totalInserted += result.rowCount;
      batchIndex++;
      console.log("result", result);
    }
    console.log(totalInserted, batchIndex);
  } catch (error) {
    console.log("error", error);
    // res.status(500).json({ message: "Internal server error" });
  }
};
await insertionHandler();
