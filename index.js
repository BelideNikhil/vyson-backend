import express from "express";
import dbPool from "./db.js";
import { generateAlphanumeric } from "./utils.js";

const app = express();
const port = 3000;
app.use(express.json()); // Parses JSON payloads

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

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

// Get limited urls
app.get("/api/original-urls", async (req, res) => {
  try {
    let parsedLimit = parseInt(req?.query?.limit, 10);
    let limit = parsedLimit > 0 ? Math.min(parsedLimit, 100) : 10;

    const rawCursor = req?.query?.cursor;
    let cursor;
    // enter loop only when cursor is  provided
    if (rawCursor !== undefined) {
      // check it's number or anything else
      cursor = Number(rawCursor);
      if (rawCursor === "" || cursor < 0 || !Number.isInteger(cursor))
        return res.status(400).json({ message: "Invalid cursor type." });
    }

    const queryStr1 = `SELECT id,original_url FROM urls WHERE id>$1 ORDER BY id LIMIT $2`;
    const queryStr2 = `SELECT id,original_url FROM urls  ORDER BY id LIMIT $1`;
    let result;

    if (cursor) {
      result = await dbPool.query(queryStr1, [cursor, limit]);
    } else {
      result = await dbPool.query(queryStr2, [limit]);
    }
    let rows = result?.rows;
    // check if current result has rows, becuase if it's less than limit,
    //  then it means that db rows is reaching end
    let nextCursor = rows?.length === limit ? rows[rows.length - 1].id : null;

    res.status(200).json({ rows, nextCursor });
  } catch (error) {
    console.error("error", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// post 1 row to db
app.post("/api/original-urls", async (req, res) => {
  try {
    const { original_url } = req.body;
    const short_code = generateAlphanumeric();

    const result = await dbPool.query(
      "INSERT INTO urls (original_url,shortend_url) VALUES ($1,$2)",
      [original_url, short_code],
    );
    res.status(200).json({ message: "Save successful" });
  } catch (error) {
    console.error("error", error);
    res.status(500).json({ message: "Internal server error" });
  }
});
