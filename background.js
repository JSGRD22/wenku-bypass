"use strict";

const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

const PC_HOSTS = new Set(["wenku.baidu.com", "www.wenku.baidu.com"]);
const UA_URLS = [
  "*://wenku.baidu.com/*",
  "*://www.wenku.baidu.com/*",
  "*://wk.baidu.com/*",
  "*://tanbi.baidu.com/*",
  "*://wkstatic.bdimg.com/*",
  "*://wkrtcs.bdimg.com/*",
  "*://wkretype.bdimg.com/*",
  "*://edu-wenku.bdimg.com/*"
];

const REQUEST_TYPES = [
  "main_frame", "sub_frame", "stylesheet", "script", "image", "font",
  "object", "xmlhttprequest", "ping", "media", "other"
];

function redirectPcDocument(details) {
  if (details.type !== "main_frame") return {};

  let source;
  try {
    source = new URL(details.url);
  } catch (_error) {
    return {};
  }

  if (!PC_HOSTS.has(source.hostname.toLowerCase())) return {};

  // Support the usual 40-character Wenku document ID, with or without .html.
  const match = source.pathname.match(/^\/view\/([a-f0-9]{40})(?:\.html)?\/?$/i);
  if (!match) return {};

  const target = new URL(`https://wk.baidu.com/view/${match[1]}`);
  target.search = source.search;
  target.hash = source.hash || "#1";
  return { redirectUrl: target.href };
}

function rewriteUserAgent(details) {
  const headers = Array.isArray(details.requestHeaders)
    ? details.requestHeaders
    : [];
  let found = false;

  for (const header of headers) {
    if (header.name && header.name.toLowerCase() === "user-agent") {
      header.value = MOBILE_UA;
      found = true;
    }
  }
  if (!found) headers.push({ name: "User-Agent", value: MOBILE_UA });
  return { requestHeaders: headers };
}

browser.webRequest.onBeforeRequest.addListener(
  redirectPcDocument,
  {
    urls: [
      "*://wenku.baidu.com/view/*",
      "*://www.wenku.baidu.com/view/*"
    ],
    types: ["main_frame"]
  },
  ["blocking"]
);

browser.webRequest.onBeforeSendHeaders.addListener(
  rewriteUserAgent,
  { urls: UA_URLS, types: REQUEST_TYPES },
  ["blocking", "requestHeaders"]
);
