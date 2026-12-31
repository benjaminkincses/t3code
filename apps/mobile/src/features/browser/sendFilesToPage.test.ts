import { expect, it, vi } from "vite-plus/test";

import { sendFilesToPage } from "./sendFilesToPage";

it("sends picked files as bytes parts that Expo fetch accepts", async () => {
  const appendSpy = vi.spyOn(FormData.prototype, "append");
  const cleaned: string[][] = [];
  const readUris: string[] = [];
  const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
  let handoffEnds = 0;

  await sendFilesToPage(
    {
      multiple: false,
      accept: "image/*",
      uploadUrl: "https://example.com/upload",
      credentials: true,
    },
    true,
    {
      pickDocument: async () => ({
        canceled: false,
        assets: [{ uri: "file:///cache/photo.jpg", name: "photo.jpg", mimeType: "image/jpeg" }],
      }),
      readBytes: async (uri) => {
        readUris.push(uri);
        return new Uint8Array([1, 2, 3, 4]);
      },
      beginHandoff: () => () => {
        handoffEnds += 1;
      },
      removeCacheFiles: async (uris) => {
        cleaned.push([...uris]);
      },
      fetchImpl: async (url, init) => {
        fetchCalls.push({ url, init });
        return { ok: true, text: async () => "" };
      },
    },
  );

  expect(handoffEnds).toBe(1);
  expect(fetchCalls).toHaveLength(1);
  expect(fetchCalls[0]?.url).toBe("https://example.com/upload");
  expect(fetchCalls[0]?.init?.method).toBe("POST");
  expect(fetchCalls[0]?.init?.credentials).toBe("include");
  expect(fetchCalls[0]?.init?.body).toBeInstanceOf(FormData);

  const appendCall = appendSpy.mock.calls.find(([name]) => name === "file");
  const part = appendCall?.[1] as {
    name?: string;
    type?: string;
    uri?: string;
    bytes?: () => Promise<Uint8Array>;
  };
  expect(part?.uri).toBeUndefined();
  expect(part?.name).toBe("photo.jpg");
  expect(part?.type).toBe("image/jpeg");
  expect(part?.bytes).toBeTypeOf("function");
  await expect(part?.bytes?.()).resolves.toEqual(new Uint8Array([1, 2, 3, 4]));
  expect(readUris).toEqual(["file:///cache/photo.jpg"]);
  expect(cleaned).toEqual([["file:///cache/photo.jpg"]]);
});
