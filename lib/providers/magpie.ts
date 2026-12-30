import { makeOpenAICompatCall, makeOpenAICompatStream, makeOpenAICompatTestKey } from "./openai-compat";
import type { Provider } from "./types";

/**
 * Magpie (nội bộ) — provider tự thêm cho bản fork vHaGi.
 *
 * Trình duyệt không gọi thẳng magpie (magpie nằm trong tailnet, không CORS):
 * baseUrl trỏ về route same-origin `/api/magpie/v1` của chính app này, route đó
 * proxy sang magpie và giữ API key phía server (env MAGPIE_BASE_URL / MAGPIE_API_KEY /
 * MAGPIE_MODEL trong stack). Người dùng KHÔNG cần nhập key.
 */
const magpieCfg = {
  // Tương đối -> same-origin. Route: app/api/magpie/[...path]/route.ts
  baseUrl: "/api/magpie/v1",
  // Model mặc định: lấy env nếu có, không thì group/daily (đang chạy được trên magpie).
  testModel: process.env.NEXT_PUBLIC_MAGPIE_MODEL || "group/daily",
  // Magpie trả usage trong chunk cuối; để true để app hiển thị token.
  supportsStreamUsage: true,
};

export const magpie: Provider = {
  id: "magpie",
  name: "Magpie (nội bộ)",
  category: "free",
  description:
    "Model nội bộ chạy qua magpie của vHaGi — miễn phí, không cần API key. Dùng cho mọi generator.",
  free_note: "Không cần key — server vHaGi đã cấu hình sẵn.",
  get_key_url: "",
  default_model: magpieCfg.testModel,
  models: [
    {
      id: "group/daily",
      label: "Magpie group/daily (khuyên dùng)",
      pricing: { input_per_million_usd: 0, output_per_million_usd: 0 },
      context_k: 128,
      best_for: "Mặc định — nhanh, miễn phí, qua magpie nội bộ",
    },
    {
      id: "group/seotools",
      label: "Magpie group/seotools",
      pricing: { input_per_million_usd: 0, output_per_million_usd: 0 },
      context_k: 128,
      best_for: "Model nhóm seotools (nếu backend đang sống)",
    },
  ],
  testKey: makeOpenAICompatTestKey(magpieCfg, "magpie", "Magpie"),
  call: makeOpenAICompatCall(magpieCfg, "magpie"),
  stream: makeOpenAICompatStream(magpieCfg, "magpie"),
};
