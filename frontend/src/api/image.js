import client from "./client";

function assertPng(file) {
  if (!(file instanceof File) || file.type !== "image/png") {
    throw new Error("Please upload a PNG file.");
  }
}
function assertPoints(points) {
  if (!Array.isArray(points) || points.length < 3) {
    throw new Error("Provide at least 3 crop points.");
  }
}
function withAuth(headers = {}, token) {
  return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
}

export async function preview(file, points, token) {
  assertPng(file);
  assertPoints(points);

  const fd = new FormData();
  fd.append("file", file);
  fd.append("points", JSON.stringify(points));

  const resp = await client.post("/image/preview", fd, {
    headers: withAuth({}, token), 
    responseType: "blob",
  });

  const blob = resp.data;
  const url = URL.createObjectURL(blob);
  return { blob, url };
}

export async function generate(file, points, token, configId) {
  assertPng(file);
  assertPoints(points);

  const fd = new FormData();
  fd.append("file", file);
  fd.append("points", JSON.stringify(points));
  if (typeof configId === "number") fd.append("configId", String(configId));

  const resp = await client.post("/image/generate", fd, {
    headers: withAuth({}, token),
    responseType: "blob",
  });

  const blob = resp.data;
  const url = URL.createObjectURL(blob);
  return { blob, url };
}
