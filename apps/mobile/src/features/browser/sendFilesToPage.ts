import type { PreviewStreamFileChooser } from "@t3tools/client-runtime/preview/server-browser-stream";
import { getMessages, msg } from "gt-react-native";

import { beginForegroundHandoff } from "../../lib/foreground-handoff";

export interface PickedDocumentAsset {
  readonly uri: string;
  readonly name: string;
  readonly mimeType?: string | null;
}

export interface SendFilesToPageDeps {
  readonly pickDocument?: (input: { readonly multiple: boolean }) => Promise<{
    readonly canceled: boolean;
    readonly assets?: readonly PickedDocumentAsset[];
  }>;
  readonly readBytes?: (uri: string) => Promise<Uint8Array>;
  readonly beginHandoff?: () => () => void;
  readonly removeCacheFiles?: (uris: readonly string[]) => Promise<void>;
  readonly fetchImpl?: (
    url: string,
    init?: RequestInit,
  ) => Promise<{ readonly ok: boolean; readonly text: () => Promise<string> }>;
}

async function defaultPickDocument(input: { readonly multiple: boolean }) {
  const { getDocumentAsync } = await import("expo-document-picker");
  return getDocumentAsync({ multiple: input.multiple, copyToCacheDirectory: true });
}

async function defaultRemoveCacheFiles(uris: readonly string[]) {
  const { removePickerCacheFiles } = await import("../../lib/composerImages");
  return removePickerCacheFiles([...uris]);
}

async function defaultReadBytes(uri: string) {
  const { File } = await import("expo-file-system");
  return new File(uri).bytes();
}

export async function sendFilesToPage(
  chooser: PreviewStreamFileChooser,
  pick: boolean,
  deps: SendFilesToPageDeps = {},
) {
  const pickDocument = deps.pickDocument ?? defaultPickDocument;
  const readBytes = deps.readBytes ?? defaultReadBytes;
  const beginHandoff = deps.beginHandoff ?? beginForegroundHandoff;
  const removeCacheFiles = deps.removeCacheFiles ?? defaultRemoveCacheFiles;
  const fetchImpl = deps.fetchImpl ?? fetch;

  const body = new FormData();
  const stagedUris: string[] = [];
  if (pick) {
    const endHandoff = beginHandoff();
    let result: Awaited<ReturnType<typeof pickDocument>>;
    try {
      result = await pickDocument({ multiple: chooser.multiple });
    } finally {
      endHandoff();
    }
    for (const asset of result.canceled ? [] : (result.assets ?? [])) {
      stagedUris.push(asset.uri);
      // Expo's global fetch refuses React Native's `{ uri }` file parts; it reads `bytes()`.
      body.append("file", {
        bytes: () => readBytes(asset.uri),
        name: asset.name,
        type: asset.mimeType ?? "application/octet-stream",
      } as unknown as Blob);
    }
  }
  try {
    const response = await fetchImpl(chooser.uploadUrl, {
      method: "POST",
      body,
      credentials: chooser.credentials ? "include" : "omit",
    });
    if (!response.ok)
      throw new Error(
        (await response.text()) || (await getMessages())(msg("The upload was refused.")),
      );
  } finally {
    await removeCacheFiles(stagedUris);
  }
}
