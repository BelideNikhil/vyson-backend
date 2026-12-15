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
  let shortendArr = new Set([]);
  for (let i = 0; i < batchSize; i++) {
    const urlIndex = batchSize * currentBatchCount + i;
    orgArr.push(`https://example.com/random/${urlIndex}`);
    let tempCode = generateAlphanumeric(5);
    while (shortendArr.has(tempCode)) {
      tempCode = generateAlphanumeric(5);
    }
    shortendArr.add(tempCode);
  }
  return { orgArr, shortendArr };
};

const insertionHandler = async () => {
  const start = performance.now();
  const targetCount = 10000000; // 10 million
  let batchSize = 50000;
  let totalInserted = 0;
  let batchIndex = 0; // tells the while loop count

  const insertQuery = `INSERT INTO URLS (original_url,shortend_url)
      SELECT * FROM unnest($1::text[],$2::text[])
      ON CONFLICT (shortend_url) DO NOTHING`;

  try {
    while (totalInserted < targetCount) {
      const currentBatchSize = Math.min(targetCount - totalInserted, batchSize);
      const { orgArr, shortendArr } = urlArrGenerator(
        currentBatchSize,
        batchIndex,
      );
      const result = await dbPool.query(insertQuery, [
        orgArr,
        [...shortendArr],
      ]);
      totalInserted += result.rowCount;
      batchIndex++;
      if (batchIndex % 25 === 0) console.log("...running...");
    }
    const end = performance.now();
    const duration = (end - start).toFixed(2);
    console.log(`${duration} ms`);
    console.log(totalInserted, batchIndex);
  } catch (error) {
    console.log("error", error);
    // res.status(500).json({ message: "Internal server error" });
  }
};
// await insertionHandler();

const q = `
 SELECT shortend_url, original_url 
 FROM Urls WHERE shortend_url 
 IN ('gC5Ks','Vroyk','l2jsw','C3ukj','KrxxZ')`;

const orgUrlGetter = async () => {
  const loopLength = 10000000;
  const start = performance.now();
  try {
    for (let i = 0; i < loopLength; i++) {
      const { rows } = await dbPool.query(q);
    }
    const elapsed = ((performance.now() - start) / 1000).toFixed(2); //seconds
    console.log("elapsed time", elapsed);
  } catch (error) {
    console.error("error", error);
  }
};

// orgUrlGetter();
