"use client";

// Lớp dịch giao diện EN -> VI cho OpenAdKit (vHaGi) (giống cách đã làm cho seo-tool).
// - Mặc định dịch (vi). Người dùng bấm EN để tắt; lựa chọn lưu ở localStorage "oak_lang".
// - Dịch text node + placeholder/title/aria-label/alt bằng từ điển exact-match.
// - Bỏ qua script/style/code/pre và phần tử có data-no-translate; không đụng ô nhập liệu.

import { useEffect } from "react";
import autoDict from "./vi-auto.json";
import manualDict from "./vi-manual.json";

const DICT: Record<string, string> = {
  ...(autoDict as Record<string, string>),
  ...(manualDict as Record<string, string>)
};

export const LANG_STORAGE_KEY = "oak_lang";

function currentLang(): "vi" | "en" {
  if (typeof window === "undefined") return "vi";
  return window.localStorage.getItem(LANG_STORAGE_KEY) === "en" ? "en" : "vi";
}

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "NOSCRIPT"]);

function lookup(text: string): string | null {
  const key = text.replace(/\s+/g, " ").trim();
  if (!key) return null;
  const hit = DICT[key];
  if (!hit) return null;
  return hit;
}

function translateTextNode(node: Text) {
  const raw = node.nodeValue;
  if (!raw) return;
  const hit = lookup(raw);
  if (!hit) return;
  const lead = raw.match(/^\s*/)?.[0] ?? "";
  const tail = raw.match(/\s*$/)?.[0] ?? "";
  const next = lead + hit + tail;
  if (next !== raw) node.nodeValue = next;
}

function skipEl(el: Element | null): boolean {
  if (!el) return false;
  if (el.hasAttribute("data-no-translate")) return true;
  return SKIP_TAGS.has(el.tagName);
}

const ATTRS = ["placeholder", "title", "aria-label", "alt"];

function translateElement(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const hit = lookup(v);
    if (hit && hit !== v) el.setAttribute(a, hit);
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const parent = (root as Text).parentElement;
    if (!skipEl(parent)) translateTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipEl(el)) return;
  translateElement(el);
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null = w.currentNode;
  while ((n = w.nextNode())) {
    if (n.nodeType === Node.TEXT_NODE) {
      const p = (n as Text).parentElement;
      if (p && skipEl(p)) continue;
      translateTextNode(n as Text);
    } else if (n.nodeType === Node.ELEMENT_NODE) {
      translateElement(n as Element);
    }
  }
}

export function UiTranslator() {
  useEffect(() => {
    let active = false;

    const apply = () => {
      if (!active) return;
      walk(document.body);
    };

    const start = () => {
      active = currentLang() === "vi";
      document.documentElement.lang = active ? "vi" : "en";
      if (active) apply();
    };

    start();

    const mo = new MutationObserver((mutations) => {
      if (!active) return;
      for (const m of mutations) {
        if (m.type === "characterData") {
          const n = m.target;
          if (n.nodeType === Node.TEXT_NODE && !skipEl((n as Text).parentElement)) translateTextNode(n as Text);
        } else if (m.type === "attributes") {
          if (m.target.nodeType === Node.ELEMENT_NODE) translateElement(m.target as Element);
        } else {
          m.addedNodes.forEach((n) => walk(n));
        }
      }
    });

    mo.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS
    });

    const onLang = () => {
      start();
      if (active && window.localStorage.getItem(LANG_STORAGE_KEY) === "en") {
        // tắt dịch: tải lại để về nguyên bản tiếng Anh
        window.location.reload();
      }
    };
    window.addEventListener("oak-lang-change", onLang);

    return () => {
      mo.disconnect();
      window.removeEventListener("oak-lang-change", onLang);
    };
  }, []);

  return null;
}
