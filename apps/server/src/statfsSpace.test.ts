import { describe, expect, it } from "vite-plus/test";

import { statfsFreeBytes, statfsTotalBytes } from "./statfsSpace.ts";

describe("statfsSpace", () => {
  it("counts blocks in frsize units when frsize differs from bsize", () => {
    const stats = { blocks: 1000, bavail: 250, bsize: 1024 * 1024, frsize: 4096 };
    expect(statfsTotalBytes(stats)).toBe(1000 * 4096);
    expect(statfsFreeBytes(stats)).toBe(250 * 4096);
  });

  it("falls back to bsize when frsize is absent or zero", () => {
    expect(statfsFreeBytes({ blocks: 1000, bavail: 250, bsize: 4096 })).toBe(250 * 4096);
    expect(statfsTotalBytes({ blocks: 1000, bavail: 250, bsize: 4096, frsize: 0 })).toBe(
      1000 * 4096,
    );
  });

  it("keeps bigint samples in bigint", () => {
    const stats = { blocks: 1000n, bavail: 250n, bsize: 1048576n, frsize: 4096n };
    expect(statfsTotalBytes(stats)).toBe(1000n * 4096n);
    expect(statfsFreeBytes({ ...stats, frsize: 0n })).toBe(250n * 1048576n);
  });
});
