/**
 * Block counts in a statfs sample are counted in frsize units, while bsize is the preferred
 * transfer size. Multiplying block counts by bsize overstates space on filesystems where the
 * two differ, so free and total bytes always go through this helper. Samples from runtimes
 * without frsize, or reporting it as zero, keep falling back to bsize.
 */
export interface StatfsSpaceSample {
  readonly blocks: number;
  readonly bavail: number;
  readonly bsize: number;
  readonly frsize?: number;
}

export interface StatfsSpaceBigIntSample {
  readonly blocks: bigint;
  readonly bavail: bigint;
  readonly bsize: bigint;
  readonly frsize?: bigint;
}

export function statfsBlockSize(stats: StatfsSpaceSample): number;
export function statfsBlockSize(stats: StatfsSpaceBigIntSample): bigint;
export function statfsBlockSize(
  stats: StatfsSpaceSample | StatfsSpaceBigIntSample,
): number | bigint {
  return stats.frsize || stats.bsize;
}

export function statfsTotalBytes(stats: StatfsSpaceSample): number;
export function statfsTotalBytes(stats: StatfsSpaceBigIntSample): bigint;
export function statfsTotalBytes(
  stats: StatfsSpaceSample | StatfsSpaceBigIntSample,
): number | bigint {
  const blockSize = stats.frsize || stats.bsize;
  return (stats.blocks as number) * (blockSize as unknown as number);
}

export function statfsFreeBytes(stats: StatfsSpaceSample): number;
export function statfsFreeBytes(stats: StatfsSpaceBigIntSample): bigint;
export function statfsFreeBytes(
  stats: StatfsSpaceSample | StatfsSpaceBigIntSample,
): number | bigint {
  const blockSize = stats.frsize || stats.bsize;
  return (stats.bavail as number) * (blockSize as unknown as number);
}
