import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "5s", target: 30 },
    { duration: "20s", target: 30 },
    { duration: "5s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<500"], //95% request must be done under 500ms
    http_req_failed: ["rate<0.01"], //error rate must be less 1%
  },
};

export default function () {
  // Generate a unique URL for every VU and iteration
  const payload = JSON.stringify({
    original_url: `https://example.com{__VU}-${__ITER}-${Date.now()}`,
  });
  const params = {
    headers: {
      "Content-Type": "application/json",
    },
    tags: { name: "POST /api/original-urls" },
  };
  const res = http.post(
    "http://localhost:3000/api/original-urls",
    payload,
    params,
  );

  if (res.status !== 200) {
    console.log(`Failed status: ${res.status} | Body: ${res.body}`);
  }

  check(res, {
    "status is 200": (r) => r.status === 200,
    "save message returned": (r) => r.json("message") === "Save successful",
  });

  sleep(1);
}
