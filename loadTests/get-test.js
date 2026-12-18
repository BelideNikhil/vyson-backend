import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 60 },
    { duration: "1m", target: 120 },
    { duration: "2m", target: 200 },
    { duration: "1m", target: 250 },
    { duration: "30s", target: 150 },
    { duration: "30s", target: 50 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<500"], //95% request must be done under 500ms
    http_req_failed: ["rate<0.01"], //error rate must be less 1%
  },
};

export default function () {
  // Math random returns anything between 0 and 1, including them.
  const cursor = Math.floor(Math.random() * 14000000) + 1;

  const res = http.get(
    `http://localhost:3000/api/original-urls?limit=20&cursor=${cursor}`,
    {
      tags: { name: "GET /api/original-urls (cursor)" },
    },
  );
  check(res, {
    "status is 200": (r) => r.status === 200,
    "has data array": (r) => Array.isArray(r.json("rows")),
  });
  //   gap between two iterations
  sleep(1);
}
