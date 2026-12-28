import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  Sparkles,
  Calendar,
  Activity,
  HeartHandshake,
  History,
  Trash2,
  ChevronDown,
  ChevronUp,
  Users,
  UserPlus,
  Check,
  X,
  Pencil,
  Plus,
  Utensils,
  Refrigerator,
  Droplets,
  ChefHat,
  FileText,
  AlertTriangle,
  Star,
} from "lucide-react";

const STORAGE_KEY = "dietitian_family_app_v1";
const HISTORY_STORAGE_KEY = "dietitian_meal_history_v1";
const PROFILES_STORAGE_KEY = "dietitian_family_profiles_v1";
const FAVORITES_STORAGE_KEY = "dietitian_favorites_v1";
const MAX_HISTORY_ITEMS = 60;

const DEFAULT_FAMILY_PROFILES = [
  {
    id: "member_self",
    name: "自分",
    category: "一般",
    ckdStage: "G3b",
    ageGroup: "under65",
    gender: "male",
    activity: "normal",
    heightCm: "165",
    weightKg: "",
    urineOutputMl: "0",
    detail: "",
  },
  {
    id: "member_father",
    name: "お父さん",
    category: "保存期CKD",
    ckdStage: "G3b",
    ageGroup: "65to74",
    gender: "male",
    activity: "normal",
    heightCm: "168",
    weightKg: "64",
    urineOutputMl: "0",
    detail: "",
  },
  {
    id: "member_mother",
    name: "お母さん",
    category: "透析患者",
    ckdStage: "G5",
    ageGroup: "75plus",
    gender: "female",
    activity: "normal",
    heightCm: "154",
    weightKg: "50",
    urineOutputMl: "200",
    detail: "",
  },
];

const FOOD_PRESETS_PER_100G = [
  {
    label: "ごはん（白米）",
    defaultAmountG: 150,
    per100g: {
      energy_kcal: 156,
      protein_g: 2.5,
      salt_g: 0,
      potassium_mg: 29,
      phosphorus_mg: 34,
      iron_mg: 0.1,
      zinc_mg: 0.6,
      water_ml: 60,
    },
  },
  {
    label: "味噌汁・スープ（具材込）",
    defaultAmountG: 160,
    per100g: {
      energy_kcal: 30,
      protein_g: 2.0,
      salt_g: 0.9,
      potassium_mg: 85,
      phosphorus_mg: 35,
      iron_mg: 0.4,
      zinc_mg: 0.3,
      water_ml: 90,
    },
  },
  {
    label: "焼き魚（さば・鮭など）",
    defaultAmountG: 90,
    per100g: {
      energy_kcal: 220,
      protein_g: 21.0,
      salt_g: 1.2,
      potassium_mg: 320,
      phosphorus_mg: 220,
      iron_mg: 1.0,
      zinc_mg: 0.9,
      water_ml: 62,
    },
  },
  {
    label: "肉料理（鶏・豚・牛）",
    defaultAmountG: 100,
    per100g: {
      energy_kcal: 230,
      protein_g: 19.5,
      salt_g: 1.0,
      potassium_mg: 280,
      phosphorus_mg: 190,
      iron_mg: 1.5,
      zinc_mg: 2.2,
      water_ml: 60,
    },
  },
  {
    label: "野菜炒め・おひたし",
    defaultAmountG: 120,
    per100g: {
      energy_kcal: 55,
      protein_g: 2.2,
      salt_g: 0.8,
      potassium_mg: 240,
      phosphorus_mg: 45,
      iron_mg: 0.8,
      zinc_mg: 0.3,
      water_ml: 85,
    },
  },
  {
    label: "お茶・水・汁物追加分",
    defaultAmountG: 150,
    per100g: {
      energy_kcal: 0,
      protein_g: 0,
      salt_g: 0,
      potassium_mg: 5,
      phosphorus_mg: 0,
      iron_mg: 0,
      zinc_mg: 0,
      water_ml: 100,
    },
  },
];

const SEASONAL_FOODS = {
  1: ["ほうれん草", "大根", "かぶ", "ぶり", "みかん"],
  2: ["菜の花", "春キャベツ", "ブロッコリー", "かき", "いちご"],
  3: ["たけのこ", "菜の花", "春キャベツ", "さわら", "あさり"],
  4: ["新玉ねぎ", "たけのこ", "いちご", "かつお", "さやえんどう"],
  5: ["アスパラガス", "そらまめ", "きゅうり", "かつお", "びわ"],
  6: ["トマト", "なす", "きゅうり", "あじ", "梅"],
  7: ["枝豆", "とうもろこし", "モロヘイヤ", "すいか", "うなぎ"],
  8: ["かぼちゃ", "オクラ", "なす", "トマト", "桃"],
  9: ["さつまいも", "里芋", "きのこ類", "さんま", "ぶどう"],
  10: ["さつまいも", "きのこ類", "れんこん", "さけ", "柿"],
  11: ["白菜", "大根", "ブロッコリー", "さば", "りんご"],
  12: ["白菜", "ねぎ", "れんこん", "ぶり", "ゆず"],
};

const SLOW_EXERCISES = [
  "椅子に深く腰かけ、背筋を伸ばして「かかと上げ・つま先上げ」をゆっくり10回ずつ行いましょう。",
  "壁や椅子の背に軽く手を添え、息を吐きながら「片足ずつゆっくりもも上げ」を左右5回ずつ行いましょう。",
  "肩の力を抜き、鼻から3秒吸って口から6秒かけて細く息を吐く「深呼吸ストレッチ」を5回行いましょう。",
  "椅子に座ったまま、両手を組んで前に伸ばし、背中を丸める・伸ばす動きをゆっくり5回行いましょう。",
];

const AGE_GROUPS = [
  { id: "under65", label: "65歳未満" },
  { id: "65to74", label: "65〜74歳" },
  { id: "75plus", label: "75歳以上" },
];

const CKD_STAGES = [
  { id: "G1-G2", label: "G1〜G2" },
  { id: "G3a", label: "G3a" },
  { id: "G3b", label: "G3b" },
  { id: "G4", label: "G4" },
  { id: "G5", label: "G5" },
];

// 日本人の食事摂取基準：推定エネルギー必要量（kcal/日）
// [性別][年齢区分] = [活動レベルI（低い）, II（ふつう）, III（高い）]
// 65歳未満は各年齢区分（18-29/30-49/50-64）の代表値。75歳以上はIIIの設定がないためIIの値を用いる
const EER_TABLE = {
  male: {
    under65: [2250, 2650, 3000],
    "65to74": [2050, 2400, 2750],
    "75plus": [1800, 2100, 2100],
  },
  female: {
    under65: [1700, 2000, 2300],
    "65to74": [1550, 1850, 2100],
    "75plus": [1400, 1650, 1650],
  },
};

function getTodayDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDateTime(isoString) {
  try {
    const d = new Date(isoString);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${m}/${day} ${hh}:${mm}`;
  } catch {
    return "";
  }
}

function compressImageToBase64(file, maxWidth = 1024, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);

        const thumbScale = Math.min(1, 160 / img.width);
        const thumbCanvas = document.createElement("canvas");
        thumbCanvas.width = Math.round(img.width * thumbScale);
        thumbCanvas.height = Math.round(img.height * thumbScale);
        const thumbCtx = thumbCanvas.getContext("2d");
        thumbCtx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
        const thumbnailUrl = thumbCanvas.toDataURL("image/jpeg", 0.55);

        resolve({
          previewUrl: dataUrl,
          thumbnailUrl,
          base64: dataUrl.split(",")[1],
          mimeType: "image/jpeg",
        });
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function buildPriorityFocusList(detailText = "", notesText = "", category = "一般", hasLabelImage = false) {
  const combined = `${detailText} ${notesText}`.trim();
  const points = [];

  if (hasLabelImage) {
    points.push(
      "原材料・栄養成分ラベル写真あり：記載された栄養成分値（エネルギー・たんぱく質・食塩相当量など）を優先して反映し、原材料欄からリン酸塩（Na）・ポリリン酸Na・ピロリン酸Na・メタリン酸Na・pH調整剤・乳化剤・膨張剤・加工デンプンなどの添加物由来リン（無機リン）の有無を読み取って具体的に報告してください。"
    );
  }

  if (/貧血|hb|ヘモグロビン|鉄|フェリチン|esa/i.test(combined)) {
    points.push(
      "貧血・鉄関連の記載あり：鉄・たんぱく質・栄養状態の視点に触れつつ、主治医の指示や服薬状況の確認を促してください。"
    );
  }
  if (/k高め|カリウム|高k|k値/i.test(combined)) {
    points.push(
      "カリウム注意の記載あり：生野菜・果物・いも類・汁物などのカリウム量や、ゆでこぼし・水さらしなどの工夫を具体的に示してください。"
    );
  }
  if (/p高め|リン|高p|p値|無機リン|添加物|リン酸/i.test(combined)) {
    points.push(
      "リン注意の記載あり：有機リンだけでなく、加工食品・練り製品・弁当・飲料などに含まれるリン酸塩（無機リン）は吸収率が高いため、加工度合いや原材料表示の確認に注意して助言してください。"
    );
  }
  if (/血圧|降圧/i.test(combined)) {
    points.push(
      "血圧・減塩の記載あり：食塩相当量を特に意識し、汁物を残す・加工食品や外食の塩分・調味料（醤油・ソース・ドレッシング）の使い方など、無理なく続けられる減塩の工夫を具体的に示してください。"
    );
  }
  if (/水分|除水|体重増|dw|ドライ/i.test(combined) || category === "透析患者") {
    points.push(
      "水分管理の視点：汁物・飲料・料理に含まれる水分量も意識し、無理のない範囲で水分摂取の目安に配慮してください。"
    );
  }
  if (/残|半分|少なめ|多め|おかわり|調味料|ドレッシング|ソース/i.test(combined)) {
    points.push(
      "食事量・残量・調味料の補足あり：写真だけでなくテキストの残量や調味料の補足も反映して推定・評価してください。"
    );
  }

  if (detailText.trim()) {
    points.push(`検査値・体質メモ原文：「${detailText.trim()}」`);
  }
  if (notesText.trim()) {
    points.push(`食事・調理メモ原文：「${notesText.trim()}」`);
  }

  return points;
}

function estimateDishWaterMl(dish) {
  const existing = Number(dish?.nutrition?.water_ml);
  if (!Number.isNaN(existing) && existing >= 0) return Math.round(existing);

  const g = Number(dish?.estimated_amount_g) || 0;
  const name = String(dish?.name || "");
  if (/汁|スープ|お茶|水|コーヒー|紅茶|牛乳|ジュース|めんつゆ|ラーメン|うどん|そば/.test(name)) {
    return Math.round(g * 0.88);
  }
  if (/おかゆ|雑炊|シチュー|カレー|煮物|おでん|鍋|豆腐|サラダ|おひたし|果物/.test(name)) {
    return Math.round(g * 0.78);
  }
  return Math.round(g * 0.62);
}

function normalizeAndRecalculate(dishes = [], fallbackTotal = {}) {
  const normalizedDishes = (Array.isArray(dishes) ? dishes : []).map((d) => {
    const waterMl = estimateDishWaterMl(d);
    return {
      ...d,
      nutrition: {
        ...(d.nutrition || {}),
        water_ml: waterMl,
      },
    };
  });

  if (normalizedDishes.length === 0) {
    const fallbackWater = Number(fallbackTotal?.water_ml);
    return {
      dishes: normalizedDishes,
      total_nutrition: {
        ...fallbackTotal,
        water_ml: !Number.isNaN(fallbackWater) ? Math.round(fallbackWater) : 0,
      },
    };
  }

  const sums = normalizedDishes.reduce(
    (acc, d) => {
      const n = d.nutrition || {};
      acc.energy_kcal += Number(n.energy_kcal) || 0;
      acc.protein_g += Number(n.protein_g) || 0;
      acc.salt_g += Number(n.salt_g) || 0;
      acc.potassium_mg += Number(n.potassium_mg) || 0;
      acc.phosphorus_mg += Number(n.phosphorus_mg) || 0;
      acc.iron_mg += Number(n.iron_mg) || 0;
      acc.zinc_mg += Number(n.zinc_mg) || 0;
      acc.water_ml += Number(n.water_ml) || 0;
      return acc;
    },
    {
      energy_kcal: 0,
      protein_g: 0,
      salt_g: 0,
      potassium_mg: 0,
      phosphorus_mg: 0,
      iron_mg: 0,
      zinc_mg: 0,
      water_ml: 0,
    }
  );

  return {
    dishes: normalizedDishes,
    total_nutrition: {
      ...fallbackTotal,
      energy_kcal: Math.round(sums.energy_kcal),
      protein_g: Number(sums.protein_g.toFixed(1)),
      salt_g: Number(sums.salt_g.toFixed(1)),
      potassium_mg: Math.round(sums.potassium_mg),
      phosphorus_mg: Math.round(sums.phosphorus_mg),
      iron_mg: Number(sums.iron_mg.toFixed(1)),
      zinc_mg: Number(sums.zinc_mg.toFixed(1)),
      water_ml: Math.round(sums.water_ml),
    },
  };
}

function scaleDishNutrition(dish, newAmountG) {
  const safeNewG = Math.max(0, Number(newAmountG) || 0);
  const oldG = Number(dish.estimated_amount_g) || 100;
  const n = dish.nutrition || {};
  const oldWater = estimateDishWaterMl(dish);

  const basePerGram = dish._perGram || {
    energy_kcal: (Number(n.energy_kcal) || 0) / oldG,
    protein_g: (Number(n.protein_g) || 0) / oldG,
    salt_g: (Number(n.salt_g) || 0) / oldG,
    potassium_mg: (Number(n.potassium_mg) || 0) / oldG,
    phosphorus_mg: (Number(n.phosphorus_mg) || 0) / oldG,
    iron_mg: (Number(n.iron_mg) || 0) / oldG,
    zinc_mg: (Number(n.zinc_mg) || 0) / oldG,
    water_ml: oldWater / oldG,
  };

  return {
    ...dish,
    estimated_amount_g: safeNewG,
    amount_description: `約${safeNewG}g（訂正済）`,
    _perGram: basePerGram,
    nutrition: {
      ...n,
      energy_kcal: Math.round(basePerGram.energy_kcal * safeNewG),
      protein_g: Number((basePerGram.protein_g * safeNewG).toFixed(1)),
      salt_g: Number((basePerGram.salt_g * safeNewG).toFixed(1)),
      potassium_mg: Math.round(basePerGram.potassium_mg * safeNewG),
      phosphorus_mg: Math.round(basePerGram.phosphorus_mg * safeNewG),
      iron_mg: Number((basePerGram.iron_mg * safeNewG).toFixed(1)),
      zinc_mg: Number((basePerGram.zinc_mg * safeNewG).toFixed(1)),
      water_ml: Math.round(basePerGram.water_ml * safeNewG),
    },
  };
}

const buildGoogleCalendarUrl = (result, targetContext = null) => {
  const formatCalendarDate = (date) => {
    return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  };

  const now = new Date();
  const end = new Date(now.getTime() + 30 * 60 * 1000);

  const dishes = Array.isArray(result.dishes) ? result.dishes : [];
  const dishNames = dishes.map((d) => d.name).filter(Boolean);
  const memberPrefix = targetContext?.memberName ? `[${targetContext.memberName}] ` : "";
  const mealTitle =
    dishNames.length > 0
      ? `${memberPrefix}食事：${dishNames.join("、").slice(0, 35)}`
      : `${memberPrefix}食事記録`;

  const detailLines = [];
  if (targetContext?.memberName) {
    detailLines.push(`【対象者】${targetContext.memberName}`);
  }
  detailLines.push("【食事内容・栄養成分（合計）】");
  const t = result.total_nutrition || {};
  if (t.energy_kcal !== undefined) detailLines.push(`・エネルギー：${t.energy_kcal} kcal`);
  if (t.protein_g !== undefined) detailLines.push(`・たんぱく質：${t.protein_g} g`);
  if (t.salt_g !== undefined) detailLines.push(`・食塩相当量：${t.salt_g} g`);
  if (t.potassium_mg !== undefined) detailLines.push(`・カリウム：${t.potassium_mg} mg`);
  if (t.phosphorus_mg !== undefined) detailLines.push(`・リン：${t.phosphorus_mg} mg`);
  if (t.iron_mg !== undefined) detailLines.push(`・鉄：${t.iron_mg} mg`);
  if (t.zinc_mg !== undefined) detailLines.push(`・亜鉛：${t.zinc_mg} mg`);
  if (t.water_ml !== undefined) detailLines.push(`・食事由来水分量：約 ${t.water_ml} mL`);

  if (dishes.length > 0) {
    detailLines.push("");
    detailLines.push("【料理ごと】");
    dishes.forEach((d) => {
      detailLines.push(
        `・${d.name}（${d.estimated_amount_g}g）：${d.nutrition?.energy_kcal}kcal / 塩分${d.nutrition?.salt_g}g / 水分約${d.nutrition?.water_ml ?? estimateDishWaterMl(d)}mL`
      );
    });
  }

  if (result.label_analysis?.summary) {
    detailLines.push("");
    detailLines.push(`【原材料・添加物チェック】\n${result.label_analysis.summary}`);
  }

  if (targetContext) {
    detailLines.push("");
    detailLines.push("【体格・栄養指標目安】");
    const stageStr = targetContext.category === "保存期CKD" ? `（ステージ ${targetContext.ckdStage}）` : "";
    detailLines.push(
      `・区分：${targetContext.category}${stageStr} ／ ${targetContext.ageGroupLabel} ／ ${targetContext.genderLabel}`
    );
    detailLines.push(
      `・標準体重（BMI22）：${targetContext.standardWeight} kg ／ 基準体重：${targetContext.activeWeight} kg`
    );
    if (targetContext.dailyTargetKcalMin !== null && targetContext.dailyTargetKcalMin !== undefined) {
      detailLines.push(
        `・1日の目標カロリー目安：約 ${targetContext.dailyTargetKcalMin}〜${targetContext.dailyTargetKcalMax} kcal（活動レベル「${targetContext.activityLabel}」では約 ${targetContext.dailyTargetKcal} kcal・1食あたり約 ${targetContext.mealTargetKcal} kcal）`
      );
    } else if (targetContext.dailyTargetKcal) {
      detailLines.push(
        `・1日の目標カロリー目安：約 ${targetContext.dailyTargetKcal} kcal（推定エネルギー必要量・活動レベル「${targetContext.activityLabel}」／1食あたり約 ${targetContext.mealTargetKcal} kcal）`
      );
    }
    if (targetContext.category === "透析患者" && targetContext.dailyWaterLimitMl) {
      detailLines.push(
        `・1日の飲水目安（自尿${targetContext.urineOutputMl}mL＋500mL／食事の水分は含まない）：${targetContext.dailyWaterLimitMl} mL`
      );
    }
  }

  if (result.evaluation?.overall_summary) {
    detailLines.push("");
    detailLines.push(`【総合評価】\n${result.evaluation.overall_summary}`);
  }

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: mealTitle,
    details: detailLines.join("\n"),
    dates: `${formatCalendarDate(now)}/${formatCalendarDate(end)}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

const handleSaveToCalendar = (result, targetContext = null) => {
  const url = buildGoogleCalendarUrl(result, targetContext);
  window.open(url, "_blank", "noopener,noreferrer");
};

function evaluateNutrientRatio(value, target, mode = "limit") {
  const numVal = Number(value);
  const numTarget = Number(target);
  if (Number.isNaN(numVal) || !numTarget || numTarget <= 0) {
    return {
      percent: null,
      barWidth: 0,
      statusLabel: "目安なし",
      barClass: "bg-stone-300",
      badgeClass: "bg-stone-100 text-stone-600",
    };
  }

  const percent = Math.round((numVal / numTarget) * 100);
  const barWidth = Math.min(100, Math.max(4, percent));

  if (mode === "target") {
    if (percent < 70) {
      return { percent, barWidth, statusLabel: "控えめ", barClass: "bg-amber-400", badgeClass: "bg-amber-100 text-amber-900" };
    }
    if (percent <= 115) {
      return { percent, barWidth, statusLabel: "適正", barClass: "bg-emerald-500", badgeClass: "bg-emerald-100 text-emerald-900" };
    }
    return { percent, barWidth, statusLabel: "やや多め", barClass: "bg-rose-500", badgeClass: "bg-rose-100 text-rose-900" };
  }

  if (mode === "protein") {
    if (percent < 65) {
      return { percent, barWidth, statusLabel: "少なめ", barClass: "bg-amber-400", badgeClass: "bg-amber-100 text-amber-900" };
    }
    if (percent <= 105) {
      return { percent, barWidth, statusLabel: "目安内", barClass: "bg-teal-500", badgeClass: "bg-teal-100 text-teal-900" };
    }
    return { percent, barWidth, statusLabel: "超過注意", barClass: "bg-rose-500", badgeClass: "bg-rose-100 text-rose-900" };
  }

  if (percent <= 85) {
    return { percent, barWidth, statusLabel: "良好", barClass: "bg-emerald-500", badgeClass: "bg-emerald-100 text-emerald-900" };
  }
  if (percent <= 105) {
    return { percent, barWidth, statusLabel: "目安付近", barClass: "bg-amber-400", badgeClass: "bg-amber-100 text-amber-900" };
  }
  return { percent, barWidth, statusLabel: "超過注意", barClass: "bg-rose-500", badgeClass: "bg-rose-100 text-rose-900" };
}


// ホーム画面への追加案内（知り合い配布用）
function InstallGuide() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [kind, setKind] = useState("android");

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    if (standalone) return;
    try {
      const dismissedAt = Number(localStorage.getItem("install_guide_dismissed_at") || 0);
      if (dismissedAt && Date.now() - dismissedAt < 30 * 24 * 60 * 60 * 1000) return;
    } catch (e) {}
    const ua = window.navigator.userAgent || "";
    if (/Line\//i.test(ua)) {
      setKind("line");
      setVisible(true);
      return;
    }
    if (/iPhone|iPad|iPod/i.test(ua)) {
      setKind("ios");
      setVisible(true);
      return;
    }
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setKind("android");
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onInstalled = () => setVisible(false);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    try { localStorage.setItem("install_guide_dismissed_at", String(Date.now())); } catch (e) {}
    setVisible(false);
  };

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (e) {}
    setDeferredPrompt(null);
    setVisible(false);
  };

  return (
    <section className="bg-teal-50 rounded-2xl p-4 shadow-sm border border-teal-200 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-bold text-teal-800">ホーム画面に追加できます</h2>
        <button type="button" onClick={dismiss} aria-label="閉じる" className="text-teal-700 p-1">
          <X className="w-5 h-5" />
        </button>
      </div>
      {kind === "android" && (
        <>
          <p className="text-sm text-stone-700 leading-relaxed">
            下のボタンを押すと、スマホのホーム画面にアプリのアイコンを置けます。次からはアイコンを押すだけで開けます。
          </p>
          <button
            type="button"
            onClick={install}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold text-base py-3 rounded-xl"
          >
            ホーム画面に追加する
          </button>
        </>
      )}
      {kind === "ios" && (
        <p className="text-sm text-stone-700 leading-relaxed">
          iPhoneでは、画面下の<strong>共有ボタン</strong>（四角に上向き矢印）を押して、
          <strong>「ホーム画面に追加」</strong>を選ぶと、アプリのアイコンを置けます。
          次からはアイコンを押すだけで開けます。
        </p>
      )}
      {kind === "line" && (
        <p className="text-sm text-stone-700 leading-relaxed">
          LINEの中で開いているため、このままではホーム画面に追加できません。
          右上のメニューから<strong>「ブラウザで開く」</strong>を選んでから、もう一度このページを開いてください。
        </p>
      )}
    </section>
  );
}

export default function App() {
  // 1枚目：料理写真用
  const albumInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  // 2枚目：原材料・栄養成分ラベル写真用
  const labelAlbumInputRef = useRef(null);
  const labelCameraInputRef = useRef(null);
  // 冷蔵庫の食材写真用
  const fridgeAlbumInputRef = useRef(null);
  const fridgeCameraInputRef = useRef(null);

  const [activeMode, setActiveMode] = useState("meal");

  const [familyProfiles, setFamilyProfiles] = useState(DEFAULT_FAMILY_PROFILES);
  const [activeProfileId, setActiveProfileId] = useState(DEFAULT_FAMILY_PROFILES[0].id);
  const [memberName, setMemberName] = useState(DEFAULT_FAMILY_PROFILES[0].name);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [isDetailSettingsOpen, setIsDetailSettingsOpen] = useState(false);
  const [showAllNutrients, setShowAllNutrients] = useState(false);
  const [showAllDailyNutrients, setShowAllDailyNutrients] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [profileSavedNotice, setProfileSavedNotice] = useState("");

  const [category, setCategory] = useState("一般");
  const [ckdStage, setCkdStage] = useState("G3b");
  const [ageGroup, setAgeGroup] = useState("under65");
  const [gender, setGender] = useState("male");
  const [activity, setActivity] = useState("normal"); // "low" | "normal" | "high"
  const [detail, setDetail] = useState("");
  const [heightCm, setHeightCm] = useState("165");
  const [weightKg, setWeightKg] = useState("");
  const [urineOutputMl, setUrineOutputMl] = useState("0");
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [notes, setNotes] = useState("");

  // 1枚目（料理写真）＆ 2枚目（原材料・栄養成分ラベル写真）
  const [imageData, setImageData] = useState(null);
  const [labelImageData, setLabelImageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState(null);
  const [latestHistoryId, setLatestHistoryId] = useState(null);
  const [clarificationAnswer, setClarificationAnswer] = useState("");

  const [isEditingDishes, setIsEditingDishes] = useState(false);
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [customDishName, setCustomDishName] = useState("");
  const [customDishAmountG, setCustomDishAmountG] = useState("100");

  const [fridgeImageData, setFridgeImageData] = useState(null);
  const [fridgeNotes, setFridgeNotes] = useState("");
  const [fridgeLoading, setFridgeLoading] = useState(false);
  const [fridgeError, setFridgeError] = useState("");
  const [detectedIngredients, setDetectedIngredients] = useState([]);
  const [suggestedRecipes, setSuggestedRecipes] = useState([]);
  const [selectedRecipeIndex, setSelectedRecipeIndex] = useState(null);
  const [recipeDetailLoading, setRecipeDetailLoading] = useState(false);
  const [recipeDetailsMap, setRecipeDetailsMap] = useState({});

  const [mealHistory, setMealHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [favoriteNotice, setFavoriteNotice] = useState("");
  const [registerNotice, setRegisterNotice] = useState("");
  const [isEditingFavorites, setIsEditingFavorites] = useState(false);
  const [selectedHistoryDate, setSelectedHistoryDate] = useState(() => getTodayDateKey());
  const [exportMonth, setExportMonth] = useState("all");
  const [expandedHistoryId, setExpandedHistoryId] = useState(null);

  useEffect(() => {
    let loadedProfiles = DEFAULT_FAMILY_PROFILES;
    try {
      const savedProfiles = JSON.parse(localStorage.getItem(PROFILES_STORAGE_KEY) || "null");
      if (Array.isArray(savedProfiles) && savedProfiles.length > 0) {
        loadedProfiles = savedProfiles;
        setFamilyProfiles(savedProfiles);
      }
    } catch {
      // ignore storage errors
    }

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.month) setMonth(saved.month);

      const targetId = saved.activeProfileId || loadedProfiles[0]?.id;
      const foundProfile = loadedProfiles.find((p) => p.id === targetId) || loadedProfiles[0];

      if (foundProfile) {
        setActiveProfileId(foundProfile.id);
        setMemberName(foundProfile.name);
        setCategory(foundProfile.category || "一般");
        setCkdStage(foundProfile.ckdStage || "G3b");
        setAgeGroup(foundProfile.ageGroup || "under65");
        setGender(foundProfile.gender || "male");
        setActivity(foundProfile.activity || "normal");
        setHeightCm(foundProfile.heightCm || "165");
        setWeightKg(foundProfile.weightKg || "");
        setUrineOutputMl(foundProfile.urineOutputMl ?? "0");
        setDetail(foundProfile.detail || "");
      }
    } catch {
      // ignore storage errors
    }

    try {
      const savedHistory = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || "[]");
      if (Array.isArray(savedHistory)) {
        setMealHistory(savedHistory);
      }
    } catch {
      // ignore storage errors
    }

    try {
      const savedFavorites = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || "[]");
      if (Array.isArray(savedFavorites)) {
        setFavorites(savedFavorites.filter((f) => f && f.title && f.total_nutrition));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          activeProfileId,
          category,
          ckdStage,
          ageGroup,
          gender,
          activity,
          detail,
          heightCm,
          weightKg,
          urineOutputMl,
          month,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [activeProfileId, category, ckdStage, ageGroup, gender, activity, detail, heightCm, weightKg, urineOutputMl, month]);

  const persistFamilyProfiles = (nextProfiles) => {
    setFamilyProfiles(nextProfiles);
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(nextProfiles));
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectProfile = (profile) => {
    setActiveProfileId(profile.id);
    setMemberName(profile.name);
    setCategory(profile.category || "一般");
    setCkdStage(profile.ckdStage || "G3b");
    setAgeGroup(profile.ageGroup || "under65");
    setGender(profile.gender || "male");
    setActivity(profile.activity || "normal");
    setHeightCm(profile.heightCm || "165");
    setWeightKg(profile.weightKg || "");
    setUrineOutputMl(profile.urineOutputMl ?? "0");
    setDetail(profile.detail || "");
    setProfileSavedNotice(`${profile.name} に切り替えました`);
    setTimeout(() => setProfileSavedNotice(""), 2000);
  };

  const handleSaveCurrentToProfile = () => {
    const cleanName = (memberName || "").trim() || "家族メンバー";
    const updated = familyProfiles.map((p) =>
      p.id === activeProfileId
        ? {
            ...p,
            name: cleanName,
            category,
            ckdStage,
            ageGroup,
            gender,
            activity,
            heightCm,
            weightKg,
            urineOutputMl,
            detail,
          }
        : p
    );
    persistFamilyProfiles(updated);
    setProfileSavedNotice(`${cleanName} の設定を保存しました`);
    setTimeout(() => setProfileSavedNotice(""), 2000);
  };

  const handleAddFamilyMember = (e) => {
    e.preventDefault();
    const trimmed = newMemberName.trim();
    if (!trimmed) return;

    const newProfile = {
      id: `member_${Date.now()}`,
      name: trimmed,
      category,
      ckdStage,
      ageGroup,
      gender,
      activity,
      heightCm,
      weightKg,
      urineOutputMl,
      detail,
    };
    const next = [...familyProfiles, newProfile];
    persistFamilyProfiles(next);
    setActiveProfileId(newProfile.id);
    setMemberName(newProfile.name);
    setNewMemberName("");
    setIsAddingMember(false);
    setProfileSavedNotice(`${trimmed} を追加しました`);
    setTimeout(() => setProfileSavedNotice(""), 2000);
  };

  const handleDeleteProfile = (profileId) => {
    if (familyProfiles.length <= 1) return;
    const next = familyProfiles.filter((p) => p.id !== profileId);
    persistFamilyProfiles(next);
    if (activeProfileId === profileId && next[0]) {
      handleSelectProfile(next[0]);
    }
  };

  const persistMealHistory = (nextList) => {
    setMealHistory(nextList);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      try {
        const stripped = nextList.map((item) => ({ ...item, thumbnailUrl: null }));
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(stripped));
      } catch {
        // ignore storage errors
      }
    }
  };

  const persistFavorites = (nextList) => {
    setFavorites(nextList);
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore storage errors
    }
  };

  // 解析結果を「よく食べるもの」に登録（同タイトルは上書き）
  const handleRegisterFavorite = () => {
    if (!result || result.status !== "success" || !result.total_nutrition) return;
    const dishNames = (Array.isArray(result.dishes) ? result.dishes : [])
      .map((d) => d.name)
      .filter(Boolean);
    const title = dishNames.length > 0 ? dishNames.join("・") : "食事記録";
    const favorite = {
      title,
      memberName: memberName || "",
      total_nutrition: result.total_nutrition,
      dishes: Array.isArray(result.dishes) ? result.dishes : [],
      registeredAt: new Date().toISOString(),
    };
    const next = [favorite, ...favorites.filter((f) => f.title !== title)];
    persistFavorites(next);
    setRegisterNotice(`「${title}」をよく食べるものに登録しました。次からは写真なしでワンタップ記録できます。`);
  };

  // よく食べるものを今日の履歴に1件記録（写真なし・既存の履歴形式）
  const handleRecordFavorite = (favorite) => {
    const now = new Date();
    const todayKey = getTodayDateKey(now);
    const newEntry = {
      id: `${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: now.toISOString(),
      dateKey: todayKey,
      title: favorite.title,
      memberName: memberName || "",
      categoryBadge: `${memberName ? `${memberName}・` : ""}${nutritionGuideline.badge}`,
      thumbnailUrl: null,
      total_nutrition: favorite.total_nutrition,
      dishes: Array.isArray(favorite.dishes) ? favorite.dishes : [],
      overall_summary: "よく食べるものからワンタップ記録",
      rawResult: {
        status: "success",
        dishes: Array.isArray(favorite.dishes) ? favorite.dishes : [],
        total_nutrition: favorite.total_nutrition,
        evaluation: { overall_summary: "よく食べるものからワンタップ記録" },
      },
    };
    persistMealHistory([newEntry, ...mealHistory].slice(0, MAX_HISTORY_ITEMS));
    setSelectedHistoryDate(todayKey);
    setFavoriteNotice(`「${favorite.title}」を今日の記録に追加しました。`);
  };

  const handleDeleteFavorite = (title) => {
    persistFavorites(favorites.filter((f) => f.title !== title));
    setFavoriteNotice(`「${title}」をよく食べるものから削除しました。`);
  };

  const applyCorrectedDishes = (nextDishes) => {
    setResult((prev) => {
      if (!prev) return prev;
      const { dishes: normalizedDishes, total_nutrition: nextTotal } = normalizeAndRecalculate(
        nextDishes,
        prev.total_nutrition
      );
      const updatedResult = {
        ...prev,
        dishes: normalizedDishes,
        total_nutrition: nextTotal,
        meta: {
          ...(prev.meta || {}),
          is_corrected: true,
        },
      };

      if (latestHistoryId) {
        const dishNames = normalizedDishes.map((d) => d.name).filter(Boolean);
        const nextTitle = dishNames.length > 0 ? dishNames.join("・") : "食事記録";
        const nextHistory = mealHistory.map((item) =>
          item.id === latestHistoryId
            ? {
                ...item,
                title: nextTitle,
                total_nutrition: nextTotal,
                dishes: normalizedDishes,
                rawResult: updatedResult,
              }
            : item
        );
        persistMealHistory(nextHistory);
      }

      return updatedResult;
    });
  };

  const handleDishNameChange = (index, newName) => {
    const currentDishes = Array.isArray(result?.dishes) ? [...result.dishes] : [];
    if (!currentDishes[index]) return;
    currentDishes[index] = { ...currentDishes[index], name: newName };
    applyCorrectedDishes(currentDishes);
  };

  const handleDishAmountChange = (index, newAmountValue) => {
    const currentDishes = Array.isArray(result?.dishes) ? [...result.dishes] : [];
    if (!currentDishes[index]) return;
    currentDishes[index] = scaleDishNutrition(currentDishes[index], newAmountValue);
    applyCorrectedDishes(currentDishes);
  };

  const handleRemoveDish = (index) => {
    const currentDishes = Array.isArray(result?.dishes) ? [...result.dishes] : [];
    const nextDishes = currentDishes.filter((_, idx) => idx !== index);
    applyCorrectedDishes(nextDishes);
  };

  const handleAddPresetDish = () => {
    const preset = FOOD_PRESETS_PER_100G[selectedPresetIdx] || FOOD_PRESETS_PER_100G[0];
    const amountG = Math.max(10, Number(customDishAmountG) || preset.defaultAmountG);
    const nameToUse = customDishName.trim() || preset.label;
    const ratio = amountG / 100;

    const newDish = {
      name: nameToUse,
      estimated_amount_g: amountG,
      amount_description: `約${amountG}g（追加・訂正）`,
      _perGram: {
        energy_kcal: preset.per100g.energy_kcal / 100,
        protein_g: preset.per100g.protein_g / 100,
        salt_g: preset.per100g.salt_g / 100,
        potassium_mg: preset.per100g.potassium_mg / 100,
        phosphorus_mg: preset.per100g.phosphorus_mg / 100,
        iron_mg: preset.per100g.iron_mg / 100,
        zinc_mg: preset.per100g.zinc_mg / 100,
        water_ml: preset.per100g.water_ml / 100,
      },
      nutrition: {
        energy_kcal: Math.round(preset.per100g.energy_kcal * ratio),
        protein_g: Number((preset.per100g.protein_g * ratio).toFixed(1)),
        salt_g: Number((preset.per100g.salt_g * ratio).toFixed(1)),
        potassium_mg: Math.round(preset.per100g.potassium_mg * ratio),
        phosphorus_mg: Math.round(preset.per100g.phosphorus_mg * ratio),
        iron_mg: Number((preset.per100g.iron_mg * ratio).toFixed(1)),
        zinc_mg: Number((preset.per100g.zinc_mg * ratio).toFixed(1)),
        water_ml: Math.round(preset.per100g.water_ml * ratio),
      },
    };

    const currentDishes = Array.isArray(result?.dishes) ? [...result.dishes] : [];
    applyCorrectedDishes([...currentDishes, newDish]);
    setCustomDishName("");
  };

  const genderLabel = useMemo(() => {
    if (gender === "male") return "男性";
    if (gender === "female") return "女性";
    return "指定なし";
  }, [gender]);

  const ageGroupLabel = useMemo(() => {
    return AGE_GROUPS.find((a) => a.id === ageGroup)?.label || "65歳未満";
  }, [ageGroup]);

  const activityLabel = useMemo(() => {
    if (activity === "low") return "低い";
    if (activity === "high") return "高い";
    return "ふつう";
  }, [activity]);

  const isElderly = ageGroup === "65to74" || ageGroup === "75plus";
  const isLateElderly = ageGroup === "75plus";

  const parsedUrineMl = useMemo(() => {
    const val = parseFloat(urineOutputMl);
    return !Number.isNaN(val) && val >= 0 ? Math.round(val) : 0;
  }, [urineOutputMl]);

  const dailyWaterLimitMl = useMemo(() => {
    if (category !== "透析患者") return null;
    return parsedUrineMl + 500;
  }, [category, parsedUrineMl]);

  const bodyMetrics = useMemo(() => {
    const h = parseFloat(heightCm);
    const w = parseFloat(weightKg);
    const hasHeight = !Number.isNaN(h) && h > 100 && h < 230;
    const standardWeight = hasHeight ? Math.round(((h / 100) ** 2) * 22 * 10) / 10 : 60;
    const activeWeight = !Number.isNaN(w) && w > 20 ? w : standardWeight;
    const bmi = hasHeight && !Number.isNaN(w) && w > 20 ? (w / ((h / 100) ** 2)).toFixed(1) : null;

    let bmiLabel = "未算出";
    if (bmi !== null) {
      const num = parseFloat(bmi);
      const lowThreshold = isElderly ? 20.0 : 18.5;
      if (num < lowThreshold) bmiLabel = isElderly ? "低栄養注意（やせ）" : "低体重（やせ）";
      else if (num < 25) bmiLabel = "目標範囲内";
      else bmiLabel = "肥満傾向";
    }

    // 1日の目標カロリー目安（kcal）
    // 透析患者：30〜35 kcal/kg標準体重（日本透析医学会「慢性透析患者の食事療法基準」2014）
    // 保存期CKD：25〜35 kcal/kg標準体重（日本腎臓学会「慢性腎臓病に対する食事療法基準」2026）
    // → 基準の範囲の中で、活動レベルにより目安（dailyTargetKcal）を選ぶ
    // 一般：推定エネルギー必要量（性別×年齢区分×活動レベル）。性別「指定なし」では数値を出さない
    let kcalPerKgRange = null;
    if (category === "透析患者") kcalPerKgRange = [30, 35];
    else if (category === "保存期CKD") kcalPerKgRange = [25, 35];

    const dailyTargetKcalMin = kcalPerKgRange ? Math.round(activeWeight * kcalPerKgRange[0]) : null;
    const dailyTargetKcalMax = kcalPerKgRange ? Math.round(activeWeight * kcalPerKgRange[1]) : null;
    const mealTargetKcalMin = kcalPerKgRange ? Math.round(dailyTargetKcalMin / 3) : null;
    const mealTargetKcalMax = kcalPerKgRange ? Math.round(dailyTargetKcalMax / 3) : null;

    let dailyTargetKcal = null;
    if (category === "透析患者") {
      const perKg = activity === "low" ? 30 : activity === "high" ? 35 : 32.5;
      dailyTargetKcal = Math.round(activeWeight * perKg);
    } else if (category === "保存期CKD") {
      const perKg = activity === "low" ? 25 : activity === "high" ? 35 : 30;
      dailyTargetKcal = Math.round(activeWeight * perKg);
    } else if (gender === "male" || gender === "female") {
      const idx = activity === "low" ? 0 : activity === "high" ? 2 : 1;
      dailyTargetKcal = EER_TABLE[gender][ageGroup][idx];
    }
    const mealTargetKcal = dailyTargetKcal ? Math.round(dailyTargetKcal / 3) : null;

    return {
      standardWeight,
      activeWeight,
      isDefaultWeight: !(!Number.isNaN(w) && w > 20),
      bmi,
      bmiLabel,
      dailyTargetKcal,
      mealTargetKcal,
      dailyTargetKcalMin,
      dailyTargetKcalMax,
      mealTargetKcalMin,
      mealTargetKcalMax,
    };
  }, [heightCm, weightKg, category, gender, ageGroup, activity, isElderly, isLateElderly]);

  const perMealTargets = useMemo(() => {
    const w = bodyMetrics.activeWeight;
    const energy_kcal = bodyMetrics.mealTargetKcal;

    let proteinPerKgMax = 1.0;
    if (category === "透析患者") {
      proteinPerKgMax = 1.2;
    } else if (category === "保存期CKD") {
      if (ckdStage === "G1-G2" || ckdStage === "G3a") proteinPerKgMax = 1.0;
      else proteinPerKgMax = isLateElderly ? 0.9 : isElderly ? 0.85 : 0.8;
    } else {
      proteinPerKgMax = isElderly ? 1.2 : 1.1;
    }
    const protein_g = Number(((w * proteinPerKgMax) / 3).toFixed(1));

    const salt_g = category === "一般" ? (gender === "female" ? 2.2 : 2.5) : 2.0;
    const potassium_mg = Math.round(2000 / 3);
    const phosphorus_mg =
      category === "透析患者"
        ? Math.round((w * proteinPerKgMax * 15) / 3)
        : Math.round(800 / 3);

    const iron_mg = gender === "female" ? Number((8.5 / 3).toFixed(1)) : Number((7.3 / 3).toFixed(1));
    const zinc_mg = gender === "female" ? Number((7.5 / 3).toFixed(1)) : Number((9.3 / 3).toFixed(1));
    const water_ml = category === "透析患者" ? Math.round(1000 / 3) : null; // 食事由来水分の参考値（飲水目安とは別枠）

    return {
      energy_kcal,
      protein_g,
      salt_g,
      potassium_mg,
      phosphorus_mg,
      iron_mg,
      zinc_mg,
      water_ml,
    };
  }, [category, ckdStage, gender, bodyMetrics, isElderly, isLateElderly, dailyWaterLimitMl]);

  const dailyTargets = useMemo(() => {
    const w = bodyMetrics.activeWeight;
    let proteinPerKgMax = 1.0;
    if (category === "透析患者") {
      proteinPerKgMax = 1.2;
    } else if (category === "保存期CKD") {
      if (ckdStage === "G1-G2" || ckdStage === "G3a") proteinPerKgMax = 1.0;
      else proteinPerKgMax = isLateElderly ? 0.9 : isElderly ? 0.85 : 0.8;
    } else {
      proteinPerKgMax = isElderly ? 1.2 : 1.1;
    }

    return {
      energy_kcal: bodyMetrics.dailyTargetKcal,
      protein_g: Number((w * proteinPerKgMax).toFixed(1)),
      salt_g: category === "一般" ? (gender === "female" ? 6.5 : 7.5) : 6.0,
      potassium_mg: 2000,
      phosphorus_mg: category === "透析患者" ? Math.round(w * proteinPerKgMax * 15) : 800,
      iron_mg: gender === "female" ? 8.5 : 7.3,
      zinc_mg: gender === "female" ? 7.5 : 9.3,
      water_ml: category === "透析患者" ? 1000 : null, // 食事由来水分の参考値（飲水目安とは別枠）
    };
  }, [category, ckdStage, gender, bodyMetrics, isElderly, isLateElderly, dailyWaterLimitMl]);

  const traceMineralText = useMemo(() => {
    const ironDaily =
      gender === "female" ? "約6.5〜10.5mg/日（1食 約2.2〜3.5mg目安）" : "約7.0〜7.5mg/日（1食 約2.3〜2.5mg目安）";
    const zincDaily =
      gender === "female" ? "約7.0〜8.0mg/日（1食 約2.3〜2.7mg目安）" : "約9.0〜9.5mg/日（1食 約3.0〜3.2mg目安）";
    if (category === "透析患者") {
      return `鉄 ${ironDaily}・亜鉛 ${zincDaily}（※貧血治療・ESA/鉄剤・亜鉛製剤や採血値に合わせて個別調整）`;
    }
    if (category === "保存期CKD") {
      return `鉄 ${ironDaily}・亜鉛 ${zincDaily}（※腎性貧血・味覚低下・検査値に応じて個別調整）`;
    }
    return `鉄 ${ironDaily}・亜鉛 ${zincDaily}`;
  }, [category, gender]);

  const nutritionGuideline = useMemo(() => {
    const w = bodyMetrics.activeWeight;
    const dailyKcal = bodyMetrics.dailyTargetKcal;
    const mealKcal = bodyMetrics.mealTargetKcal;

    if (category === "透析患者") {
      const dailyProtMin = (w * 0.9).toFixed(1);
      const dailyProtMax = (w * 1.2).toFixed(1);
      const mealProtMin = ((w * 0.9) / 3).toFixed(1);
      const mealProtMax = ((w * 1.2) / 3).toFixed(1);

      const maxProtForP = parseFloat(dailyProtMax);
      const dailyPMax = Math.round(maxProtForP * 15);
      const mealPMax = Math.round(dailyPMax / 3);
      const mealKMax = Math.round(2000 / 3);

      return {
        badge: `透析患者・${ageGroupLabel}`,
        energyText: `1日 約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal（活動レベル${activityLabel}では約${dailyKcal}kcal・1食 約${mealKcal}kcal）`,
        proteinText: `1日 ${dailyProtMin}〜${dailyProtMax}g（1食 ${mealProtMin}〜${mealProtMax}g）`,
        saltAndMineralText: `食塩 6g/日未満（1食 2.0g未満）／ カリウム 2,000mg/日以下（1食 約${mealKMax}mg以下目安）／ リン たんぱく質×15mg以下（上限目安 約${dailyPMax}mg/日・1食 約${mealPMax}mg以下）`,
        waterText: `1日 飲水目安 ${dailyWaterLimitMl}mL（自尿 ${parsedUrineMl}mL ＋ 500mL／食事の水分は含まない。食事由来水分は1日約800〜1,000mLが別枠の参考）`,
        traceMineralText,
        clinicalNote: isElderly
          ? "高齢の透析患者さんではPEW・フレイル予防のためエネルギーとたんぱく質を確保しつつ、リン・カリウム・食塩・水分（自尿＋500mL）を採血値や体重増加に合わせて調整しましょう。"
          : "透析ガイドラインに基づき、エネルギー・たんぱく質を確保しつつ、カリウム（2,000mg/日以下）・リン・食塩（6g/日未満）・飲水（自尿＋500mL目安、食事の水分は別枠）の蓄積を防ぎましょう。",
      };
    }

    if (category === "保存期CKD") {
      if (ckdStage === "G1-G2") {
        return {
          badge: `保存期CKD ${ckdStage}・${ageGroupLabel}`,
          energyText: `1日 約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal（活動レベル${activityLabel}では約${dailyKcal}kcal・1食 約${mealKcal}kcal）`,
          proteinText: "過剰摂取を控える（目安 0.8〜1.0g/kg/日・厳格な制限は不要）",
          saltAndMineralText: "食塩 6g/日未満（1食 約2.0g以下目安）／ K・Pは検査値が高めなら個別調整",
          waterText: "脱水予防のため適切な飲水を心がける（医師から水分指示がある場合は指示優先）",
          traceMineralText,
          clinicalNote:
            "2026年版基準に基づき、G1〜G2では厳しいたんぱく質制限よりも減塩と適正エネルギー維持、生活習慣の整えを重視します。",
        };
      }

      if (ckdStage === "G3a") {
        return {
          badge: `保存期CKD ${ckdStage}・${ageGroupLabel}`,
          energyText: `1日 約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal（活動レベル${activityLabel}では約${dailyKcal}kcal・1食 約${mealKcal}kcal）`,
          proteinText: `1日 ${(w * 0.8).toFixed(1)}〜${(w * 1.0).toFixed(1)}g（1食 ${((w * 0.8) / 3).toFixed(1)}〜${((w * 1.0) / 3).toFixed(1)}g目安）`,
          saltAndMineralText: "食塩 6g/日未満（1食 約2.0g以下）／ K・Pは血清値に応じて個別調整",
          waterText: "脱水予防のため適切な飲水を心がける（浮腫や心不全合併時は医師指示優先）",
          traceMineralText,
          clinicalNote: isElderly
            ? "65歳以上ではフレイル・サルコペニア予防を優先し、一律の厳格制限よりも食事量とエネルギーの確保を重視します。"
            : "たんぱく質の摂りすぎを避けつつ、エネルギー不足にならないよう主食や良質な脂質もバランスよく確保しましょう。",
        };
      }

      const minFactor = isLateElderly ? 0.75 : isElderly ? 0.7 : 0.6;
      const maxFactor = isLateElderly ? 0.9 : isElderly ? 0.85 : 0.8;
      const dailyProtMin = (w * minFactor).toFixed(1);
      const dailyProtMax = (w * maxFactor).toFixed(1);
      const mealProtMin = ((w * minFactor) / 3).toFixed(1);
      const mealProtMax = ((w * maxFactor) / 3).toFixed(1);

      const potassiumNote =
        ckdStage === "G4" || ckdStage === "G5"
          ? "カリウム（目安1,500mg/日以下）・リンは血清値や主治医指示で個別調整"
          : "カリウム・リンは血清値が基準内の場合は過度な制限を避け個別判断（制限時はカリウム目安2,000mg/日以下）";

      return {
        badge: `保存期CKD ${ckdStage}・${ageGroupLabel}`,
        energyText: `1日 約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal（活動レベル${activityLabel}では約${dailyKcal}kcal・1食 約${mealKcal}kcal・エネルギー確保重視）`,
        proteinText: `1日 ${dailyProtMin}〜${dailyProtMax}g（1食 ${mealProtMin}〜${mealProtMax}g目安※医師指示優先）`,
        saltAndMineralText: `食塩 6g/日未満（1食 約2.0g以下）／ ${potassiumNote}`,
        waterText: "むくみ・尿量・心機能に応じて医師指示を確認",
        traceMineralText,
        clinicalNote: isElderly
          ? `${ageGroupLabel}の${ckdStage}では、過度なたんぱく質・カリウム制限による低栄養や筋力低下を防ぐため、緩やかな個別調整と十分なエネルギー摂取（25〜35kcal/kg）が重視されます。`
          : `2026年版基準を踏まえ、${ckdStage}ではたんぱく質調整と同時にエネルギー確保（25〜35kcal/kg）を徹底し、定期的な検査値と栄養評価で見直します。`,
      };
    }

    return {
      badge: `一般・${ageGroupLabel}`,
      energyText: dailyKcal
        ? `1日 約${dailyKcal}kcal（推定エネルギー必要量・活動レベル${activityLabel}／1食 約${mealKcal}kcal）`
        : "主食・主菜・副菜のバランス（野菜120g目安）を心がけてください",
      proteinText: isElderly
        ? `1日 ${(w * 1.0).toFixed(1)}〜${(w * 1.2).toFixed(1)}g（フレイル予防のためしっかり確保）`
        : `1日 ${(w * 0.9).toFixed(1)}〜${(w * 1.1).toFixed(1)}g（主食・主菜・副菜バランス）`,
      saltAndMineralText:
        gender === "female"
          ? "食塩 6.5g/日未満（1食 約2.0〜2.2g以下目安）／ K・Pはバランス食で自然摂取"
          : "食塩 7.5g/日未満（1食 約2.5g以下目安）／ K・Pはバランス食で自然摂取",
      waterText: "こまめな水分補給を心がけましょう",
      traceMineralText,
      clinicalNote: isElderly
        ? "65歳以上では「メタボ予防」から「フレイル・低栄養予防」へ切り替え、たんぱく質とエネルギーをしっかり摂ることが大切です。"
        : "主食・主菜・副菜をそろえ、野菜や海藻・きのこ類も取り入れて塩分控えめのバランスを意識しましょう。",
    };
  }, [
    category,
    ckdStage,
    ageGroupLabel,
    gender,
    bodyMetrics,
    isElderly,
    isLateElderly,
    traceMineralText,
    dailyWaterLimitMl,
    parsedUrineMl,
    activityLabel,
  ]);

  const priorityFocusPoints = useMemo(
    () => buildPriorityFocusList(detail, `${notes} ${fridgeNotes}`, category, Boolean(labelImageData)),
    [detail, notes, fridgeNotes, category, labelImageData]
  );

  const targetContext = useMemo(
    () => ({
      memberName,
      category,
      ckdStage,
      ageGroup,
      ageGroupLabel,
      gender,
      genderLabel,
      standardWeight: bodyMetrics.standardWeight,
      activeWeight: bodyMetrics.activeWeight,
      dailyTargetKcal: bodyMetrics.dailyTargetKcal,
      mealTargetKcal: bodyMetrics.mealTargetKcal,
      dailyTargetKcalMin: bodyMetrics.dailyTargetKcalMin,
      dailyTargetKcalMax: bodyMetrics.dailyTargetKcalMax,
      mealTargetKcalMin: bodyMetrics.mealTargetKcalMin,
      mealTargetKcalMax: bodyMetrics.mealTargetKcalMax,
      activityLabel,
      urineOutputMl: parsedUrineMl,
      dailyWaterLimitMl,
      proteinRangeText: nutritionGuideline.proteinText,
      saltAndMineralText: nutritionGuideline.saltAndMineralText,
      traceMineralText: nutritionGuideline.traceMineralText,
    }),
    [
      memberName,
      category,
      ckdStage,
      ageGroup,
      ageGroupLabel,
      gender,
      genderLabel,
      bodyMetrics,
      activityLabel,
      parsedUrineMl,
      dailyWaterLimitMl,
      nutritionGuideline,
    ]
  );

  const calorieGuidanceComment = useMemo(() => {
    const mealEnergy = Number(result?.total_nutrition?.energy_kcal);
    if (!result || Number.isNaN(mealEnergy) || mealEnergy <= 0) return "";
    if (bodyMetrics.mealTargetKcal === null) return "";

    const diff = Math.round(mealEnergy - bodyMetrics.mealTargetKcal);
    const stagePart = category === "保存期CKD" ? `（${ckdStage}）` : "";
    const baseInfo =
      bodyMetrics.dailyTargetKcalMin !== null
        ? `${memberName ? `${memberName}（` : ""}${category}${stagePart}・${ageGroupLabel}・${genderLabel}・基準体重${bodyMetrics.activeWeight}kg${memberName ? "）" : ""}の1日目安は約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal、活動レベル「${activityLabel}」での1食目安は約${bodyMetrics.mealTargetKcal}kcalです。`
        : `一般・${ageGroupLabel}・${genderLabel}の推定エネルギー必要量は1日約${bodyMetrics.dailyTargetKcal}kcal（活動レベル「${activityLabel}」）、1食あたり約${bodyMetrics.mealTargetKcal}kcalです。`;

    if (Math.abs(diff) <= 100) {
      return `${baseInfo} 今回の食事（${mealEnergy}kcal）は1食目安にほぼ沿っています。${nutritionGuideline.clinicalNote}`;
    }
    if (diff > 100) {
      return `${baseInfo} 今回の食事（${mealEnergy}kcal）は1食目安より約${diff}kcal多めです。次の食事や間食、検査値に合わせて無理なく調整しましょう。`;
    }
    return `${baseInfo} 今回の食事（${mealEnergy}kcal）は1食目安より約${Math.abs(diff)}kcal控えめです。エネルギー不足による低栄養・体力低下にならないよう必要量を意識しましょう。`;
  }, [result, bodyMetrics, memberName, category, ckdStage, ageGroupLabel, genderLabel, activityLabel, nutritionGuideline]);

  const nutrientGaugeItems = useMemo(() => {
    const t = result?.total_nutrition || {};
    const items = [
      { key: "energy", label: "エネルギー", value: t.energy_kcal, unit: "kcal", target: perMealTargets.energy_kcal, mode: "target" },
      { key: "protein", label: "たんぱく質", value: t.protein_g, unit: "g", target: perMealTargets.protein_g, mode: "protein" },
      { key: "salt", label: "食塩", value: t.salt_g, unit: "g", target: perMealTargets.salt_g, mode: "limit" },
      { key: "potassium", label: "カリウム", value: t.potassium_mg, unit: "mg", target: perMealTargets.potassium_mg, mode: "limit" },
      { key: "phosphorus", label: "リン", value: t.phosphorus_mg, unit: "mg", target: perMealTargets.phosphorus_mg, mode: "limit" },
      { key: "iron", label: "鉄", value: t.iron_mg, unit: "mg", target: perMealTargets.iron_mg, mode: "target" },
      { key: "zinc", label: "亜鉛", value: t.zinc_mg, unit: "mg", target: perMealTargets.zinc_mg, mode: "target" },
    ];

    if (category === "透析患者" && perMealTargets.water_ml) {
      items.push({
        key: "water",
        label: "食事由来水分（参考）",
        value: t.water_ml,
        unit: "mL",
        target: perMealTargets.water_ml,
        mode: "target",
      });
    }

    return items.map((item) => ({
      ...item,
      evalInfo: evaluateNutrientRatio(item.value, item.target, item.mode),
    }));
  }, [result, perMealTargets, category]);

  const availableHistoryDates = useMemo(() => {
    const set = new Set([getTodayDateKey()]);
    mealHistory.forEach((item) => {
      if (item.dateKey) set.add(item.dateKey);
    });
    return Array.from(set).sort((a, b) => (a < b ? 1 : -1));
  }, [mealHistory]);

  const filteredDayHistory = useMemo(() => {
    return mealHistory.filter((item) => item.dateKey === selectedHistoryDate);
  }, [mealHistory, selectedHistoryDate]);

  const dailyHistoryTotals = useMemo(() => {
    const sums = {
      energy_kcal: 0,
      protein_g: 0,
      salt_g: 0,
      potassium_mg: 0,
      phosphorus_mg: 0,
      iron_mg: 0,
      zinc_mg: 0,
      water_ml: 0,
    };

    filteredDayHistory.forEach((entry) => {
      const n = entry.total_nutrition || {};
      sums.energy_kcal += Number(n.energy_kcal) || 0;
      sums.protein_g += Number(n.protein_g) || 0;
      sums.salt_g += Number(n.salt_g) || 0;
      sums.potassium_mg += Number(n.potassium_mg) || 0;
      sums.phosphorus_mg += Number(n.phosphorus_mg) || 0;
      sums.iron_mg += Number(n.iron_mg) || 0;
      sums.zinc_mg += Number(n.zinc_mg) || 0;
      const entryWater =
        n.water_ml !== undefined
          ? Number(n.water_ml) || 0
          : (entry.dishes || []).reduce((acc, d) => acc + estimateDishWaterMl(d), 0);
      sums.water_ml += entryWater;
    });

    return {
      energy_kcal: Math.round(sums.energy_kcal),
      protein_g: Number(sums.protein_g.toFixed(1)),
      salt_g: Number(sums.salt_g.toFixed(1)),
      potassium_mg: Math.round(sums.potassium_mg),
      phosphorus_mg: Math.round(sums.phosphorus_mg),
      iron_mg: Number(sums.iron_mg.toFixed(1)),
      zinc_mg: Number(sums.zinc_mg.toFixed(1)),
      water_ml: Math.round(sums.water_ml),
    };
  }, [filteredDayHistory]);

  const dailyGaugeItems = useMemo(() => {
    const items = [
      { key: "energy", label: "エネルギー", value: dailyHistoryTotals.energy_kcal, unit: "kcal", target: dailyTargets.energy_kcal, mode: "target" },
      { key: "protein", label: "たんぱく質", value: dailyHistoryTotals.protein_g, unit: "g", target: dailyTargets.protein_g, mode: "protein" },
      { key: "salt", label: "食塩", value: dailyHistoryTotals.salt_g, unit: "g", target: dailyTargets.salt_g, mode: "limit" },
      { key: "potassium", label: "カリウム", value: dailyHistoryTotals.potassium_mg, unit: "mg", target: dailyTargets.potassium_mg, mode: "limit" },
      { key: "phosphorus", label: "リン", value: dailyHistoryTotals.phosphorus_mg, unit: "mg", target: dailyTargets.phosphorus_mg, mode: "limit" },
      { key: "iron", label: "鉄", value: dailyHistoryTotals.iron_mg, unit: "mg", target: dailyTargets.iron_mg, mode: "target" },
      { key: "zinc", label: "亜鉛", value: dailyHistoryTotals.zinc_mg, unit: "mg", target: dailyTargets.zinc_mg, mode: "target" },
    ];

    if (category === "透析患者" && dailyTargets.water_ml) {
      items.push({
        key: "water",
        label: "食事由来水分（参考）",
        value: dailyHistoryTotals.water_ml,
        unit: "mL",
        target: dailyTargets.water_ml,
        mode: "target",
      });
    }

    return items.map((item) => ({
      ...item,
      evalInfo: evaluateNutrientRatio(item.value, item.target, item.mode),
    }));
  }, [dailyHistoryTotals, dailyTargets, category]);

  // 飲水目安（自尿＋500mL）は食事の水分とは別枠。食事水分を差し引いた「あと飲める量」は表示しない
  const remainingDrinkableWaterMl = null;

  // 今日の履歴合計（dailyHistoryTotals と同じ集計を今日分に適用）
  const todayHistoryEntries = useMemo(
    () => mealHistory.filter((item) => item.dateKey === getTodayDateKey()),
    [mealHistory]
  );

  const todayHistoryTotals = useMemo(() => {
    const sums = { energy_kcal: 0, salt_g: 0, potassium_mg: 0, phosphorus_mg: 0, water_ml: 0 };
    todayHistoryEntries.forEach((entry) => {
      const n = entry.total_nutrition || {};
      sums.energy_kcal += Number(n.energy_kcal) || 0;
      sums.salt_g += Number(n.salt_g) || 0;
      sums.potassium_mg += Number(n.potassium_mg) || 0;
      sums.phosphorus_mg += Number(n.phosphorus_mg) || 0;
      sums.water_ml +=
        n.water_ml !== undefined
          ? Number(n.water_ml) || 0
          : (entry.dishes || []).reduce((acc, d) => acc + estimateDishWaterMl(d), 0);
    });
    return {
      energy_kcal: Math.round(sums.energy_kcal),
      salt_g: Number(sums.salt_g.toFixed(1)),
      potassium_mg: Math.round(sums.potassium_mg),
      phosphorus_mg: Math.round(sums.phosphorus_mg),
      water_ml: Math.round(sums.water_ml),
    };
  }, [todayHistoryEntries]);

  // 1日の残り枠（既存の dailyTargets を再利用。区分で項目を選ぶ）
  const remainingTodayItems = useMemo(() => {
    const defs =
      category === "透析患者"
        ? [
            { key: "salt", label: "食塩", value: todayHistoryTotals.salt_g, target: dailyTargets.salt_g, unit: "g", decimals: 1 },
            { key: "water", label: "食事水分", value: todayHistoryTotals.water_ml, target: dailyTargets.water_ml, unit: "mL", decimals: 0 },
            { key: "phosphorus", label: "リン", value: todayHistoryTotals.phosphorus_mg, target: dailyTargets.phosphorus_mg, unit: "mg", decimals: 0 },
            { key: "potassium", label: "カリウム", value: todayHistoryTotals.potassium_mg, target: dailyTargets.potassium_mg, unit: "mg", decimals: 0 },
          ]
        : category === "保存期CKD"
          ? [
              { key: "salt", label: "食塩", value: todayHistoryTotals.salt_g, target: dailyTargets.salt_g, unit: "g", decimals: 1 },
              { key: "phosphorus", label: "リン", value: todayHistoryTotals.phosphorus_mg, target: dailyTargets.phosphorus_mg, unit: "mg", decimals: 0 },
              { key: "potassium", label: "カリウム", value: todayHistoryTotals.potassium_mg, target: dailyTargets.potassium_mg, unit: "mg", decimals: 0 },
            ]
          : [
              { key: "salt", label: "食塩", value: todayHistoryTotals.salt_g, target: dailyTargets.salt_g, unit: "g", decimals: 1 },
              { key: "energy", label: "エネルギー", value: todayHistoryTotals.energy_kcal, target: dailyTargets.energy_kcal, unit: "kcal", decimals: 0 },
            ];
    return defs
      .filter((item) => item.target)
      .map((item) => ({
        ...item,
        remaining: Number((item.target - item.value).toFixed(item.decimals)),
      }));
  }, [category, todayHistoryTotals, dailyTargets]);

  // 履歴のCSV書き出し（月別／全期間）と月ごと削除
  const historyMonths = useMemo(() => {
    const set = new Set(
      mealHistory.map((item) => (item.dateKey || "").slice(0, 7)).filter(Boolean)
    );
    return Array.from(set).sort().reverse();
  }, [mealHistory]);

  const handleExportHistoryHtml = () => {
    const target =
      exportMonth === "all"
        ? mealHistory
        : mealHistory.filter((item) => (item.dateKey || "").startsWith(exportMonth));
    if (target.length === 0) {
      setErrorMsg("書き出す記録がありません。");
      return;
    }
    const escHtml = (v) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const periodLabel = exportMonth === "all" ? "全期間" : exportMonth;
    const cards = [...target]
      .reverse()
      .map((entry) => {
        const n = entry.total_nutrition || {};
        const dishLines = (entry.dishes || [])
          .map((d) => {
            const dn = d.nutrition || {};
            return `<li>${escHtml(d.name)}（約${d.estimated_amount_g ?? "?"}g）：${dn.energy_kcal ?? "—"}kcal / たんぱく質${dn.protein_g ?? "—"}g / 食塩${dn.salt_g ?? "—"}g</li>`;
          })
          .join("");
        const img = entry.thumbnailUrl
          ? `<img src="${entry.thumbnailUrl}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:8px;">`
          : "";
        return `<div class="card"><div class="head">${img}<div><div class="meta">${escHtml(formatDisplayDateTime(entry.createdAt))} ${escHtml(entry.categoryBadge || "")}</div><div class="title">${escHtml(entry.title)}</div><div class="total">${n.energy_kcal ?? "—"}kcal / たんぱく質${n.protein_g ?? "—"}g / 食塩${n.salt_g ?? "—"}g / カリウム${n.potassium_mg ?? "—"}mg / リン${n.phosphorus_mg ?? "—"}mg / 水分約${n.water_ml ?? "—"}mL</div></div></div>${dishLines ? `<ul>${dishLines}</ul>` : ""}${entry.overall_summary ? `<p class="summary">${escHtml(entry.overall_summary)}</p>` : ""}</div>`;
      })
      .join("\n");
    const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>食事履歴 ${periodLabel}｜うちの管理栄養士</title>
<style>body{font-family:sans-serif;font-size:15px;line-height:1.6;color:#1c1917;max-width:720px;margin:0 auto;padding:16px;background:#fafaf9}h1{font-size:19px}.card{background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:12px;margin-bottom:12px}.head{display:flex;gap:12px}.meta{font-size:12px;color:#78716c}.title{font-weight:bold}.total{font-size:13px;color:#44403c}ul{margin:8px 0 0;padding-left:20px;font-size:13px}.summary{margin:8px 0 0;font-size:13px;color:#44403c}</style>
</head>
<body>
<h1>食事履歴（${periodLabel}）全${target.length}件</h1>
<p>うちの管理栄養士アプリから書き出し。数値は写真からの推定目安です。</p>
${cards}
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      exportMonth === "all" ? "meal-history-all.html" : `meal-history-${exportMonth}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeleteHistoryMonth = () => {
    if (exportMonth === "all") return;
    const target = mealHistory.filter((item) => (item.dateKey || "").startsWith(exportMonth));
    if (target.length === 0) return;
    if (!window.confirm(`${exportMonth} の記録 ${target.length}件をすべて削除します。よろしいですか？`)) return;
    const next = mealHistory.filter((item) => !(item.dateKey || "").startsWith(exportMonth));
    persistMealHistory(next);
    setExpandedHistoryId(null);
    setLatestHistoryId(null);
  };

  const handleDeleteHistoryItem = (id) => {
    const next = mealHistory.filter((item) => item.id !== id);
    persistMealHistory(next);
    if (expandedHistoryId === id) setExpandedHistoryId(null);
    if (latestHistoryId === id) setLatestHistoryId(null);
  };

  // 1枚目（料理写真）の選択ハンドラ
  const handleSelectDishPhoto = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    setErrorMsg("");
    try {
      const compressed = await compressImageToBase64(file, 1024, 0.82);
      setImageData(compressed);
    } catch {
      setErrorMsg("料理写真の読み込みに失敗しました");
    }
  };

  // 2枚目（原材料・栄養成分ラベル写真）の選択ハンドラ（文字が潰れないよう高解像度1400px）
  const handleSelectLabelPhoto = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    setErrorMsg("");
    try {
      const compressed = await compressImageToBase64(file, 1400, 0.88);
      setLabelImageData(compressed);
    } catch {
      setErrorMsg("原材料ラベル写真の読み込みに失敗しました");
    }
  };

  // ① 料理写真 ＋ 原材料ラベルの2枚同時（または1枚ずつ）解析実行
  const handleAnalyzeMealAndLabel = async (overrideNotes = null) => {
    if (!imageData && !labelImageData) {
      setErrorMsg("料理写真または原材料ラベル写真のどちらかを撮影・選択してください。");
      return;
    }

    setErrorMsg("");
    setIsEditingDishes(false);
    try {
      setLoading(true);
      const hasBoth = Boolean(imageData && labelImageData);
      const hasLabelOnly = Boolean(!imageData && labelImageData);
      const combinedNotes = overrideNotes !== null ? `${notes} / 補足回答: ${overrideNotes}` : notes;
      const focusPoints = buildPriorityFocusList(detail, combinedNotes, category, Boolean(labelImageData));

      const stageDetail =
        category === "保存期CKD"
          ? `対象:${memberName || "未指定"} / CKDステージ:${ckdStage} / 年齢区分:${ageGroupLabel} / 検査値・補足:${detail || "なし"} / 重点確認:${focusPoints.join(" | ")}`
          : category === "透析患者"
            ? `対象:${memberName || "未指定"} / 年齢区分:${ageGroupLabel} / 1日飲水目安:${dailyWaterLimitMl}mL(自尿${parsedUrineMl}+500、食事の水分は含まない) / 検査値・補足:${detail || "なし"} / 重点確認:${focusPoints.join(" | ")}`
            : `対象:${memberName || "未指定"} / 年齢区分:${ageGroupLabel} / 検査値・補足:${detail || "なし"} / 重点確認:${focusPoints.join(" | ")}`;

      const imageInstruction = hasBoth
        ? `【添付画像の構成（2枚同時解析）】\n・1枚目の画像：実際に食べる料理・弁当・食品の写真\n・2枚目の画像：パッケージ裏面の原材料表示・栄養成分表示ラベルの写真\n1枚目の料理の見た目・量と、2枚目のラベルに記載された栄養成分表示（kcal、たんぱく質、食塩相当量など）および原材料・添加物表示の両方を照合して解析してください。`
        : hasLabelOnly
          ? `【添付画像の構成（原材料・栄養成分ラベル解析）】\n・添付画像はパッケージ裏面の原材料表示・栄養成分表示ラベルです。記載された数値と添加物（特にリン酸塩などの無機リン）を詳しく読み取って解析してください。`
          : `【添付画像の構成（料理写真解析）】\n・添付画像は食事の写真です。写っている料理と量を推定して解析してください。`;

      const promptOverride = [
        `あなたは臨床経験豊富な日本の管理栄養士です。対象者（${memberName || "対象者"}・${nutritionGuideline.badge}・${genderLabel}・基準体重${bodyMetrics.activeWeight}kg）の食事を分析してください。`,
        imageInstruction,
        `1日の目安：${nutritionGuideline.energyText} / ${nutritionGuideline.proteinText} / ${nutritionGuideline.saltAndMineralText} / ${nutritionGuideline.waterText} / ${nutritionGuideline.traceMineralText}。`,
        focusPoints.length > 0 ? `【特に重視して評価・助言するポイント】\n- ${focusPoints.join("\n- ")}` : "",
        `【無機リン（添加物由来リン）の重要ルール】原材料欄に「リン酸塩（Na）」「ポリリン酸Na」「ピロリン酸Na」「メタリン酸Na」「pH調整剤」「乳化剤」「膨張剤」「加工デンプン」「調味料（アミノ酸等）」などがある場合、添加物由来のリン（無機リン）は吸収率が約90〜100％と非常に高いため、必ず detected_additives と inorganic_phosphorus_risk に明記し、リン管理の観点から具体的に注意喚起してください。栄養成分表示にリン量が未記載の場合も、食材＋添加物リスクから推定リン量を算出し、無機リン上乗せの注意を添えてください。`,
        `必ず次のJSON形式のみで返答してください：{"status":"success","meta":{"disclaimer":"写真・表示からの推定目安です。主治医・担当管理栄養士の指示を優先してください。","analyzed_with_label":${Boolean(labelImageData)}},"label_analysis":{"has_label":${Boolean(labelImageData)},"inorganic_phosphorus_risk":"高 / 中 / 低 / ラベルなし","detected_additives":["リン酸塩(Na)","pH調整剤"],"nutrition_label_read":"ラベルから読み取った栄養成分表示の要約（未添付なら空文字）","summary":"原材料・添加物・無機リンに関する管理栄養士の判定コメント"},"total_nutrition":{"energy_kcal":0,"protein_g":0,"salt_g":0,"potassium_mg":0,"phosphorus_mg":0,"iron_mg":0,"zinc_mg":0,"water_ml":0},"dishes":[{"name":"料理名","estimated_amount_g":100,"nutrition":{"energy_kcal":0,"protein_g":0,"salt_g":0,"potassium_mg":0,"phosphorus_mg":0,"iron_mg":0,"zinc_mg":0,"water_ml":0}}],"evaluation":{"overall_summary":"","good_points":[{"title":"","detail":""}],"caution_points":[{"target_dish":"","detail":""}],"actionable_tips":[{"action":"","expected_effect":""}],"warm_closing_message":""}}`,
      ]
        .filter(Boolean)
        .join("\n");

      const primaryImg = imageData || labelImageData;
      const imagesPayload = [
        ...(imageData ? [{ role: "meal_photo", base64: imageData.base64, mimeType: imageData.mimeType }] : []),
        ...(labelImageData ? [{ role: "ingredient_label", base64: labelImageData.base64, mimeType: labelImageData.mimeType }] : []),
      ];

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: hasBoth ? "meal_and_label_analysis" : labelImageData ? "label_analysis" : "meal_analysis",
          imageBase64: primaryImg.base64,
          mimeType: primaryImg.mimeType,
          labelImageBase64: labelImageData?.base64 || null,
          labelMimeType: labelImageData?.mimeType || null,
          images: imagesPayload,
          category,
          ckdStage: category === "保存期CKD" ? ckdStage : null,
          ageGroup: ageGroupLabel,
          gender: genderLabel,
          detail: stageDetail,
          priorityFocus: focusPoints,
          heightCm,
          weightKg: bodyMetrics.activeWeight,
          standardWeightKg: bodyMetrics.standardWeight,
          dailyTargetKcal: bodyMetrics.dailyTargetKcal,
          mealTargetKcal: bodyMetrics.mealTargetKcal,
          dailyTargetKcalMin: bodyMetrics.dailyTargetKcalMin,
          dailyTargetKcalMax: bodyMetrics.dailyTargetKcalMax,
          activity: activityLabel,
          dailyWaterLimitMl,
          month,
          notes: combinedNotes,
          targetPerMeal: `${nutritionGuideline.energyText} / ${nutritionGuideline.proteinText} / ${nutritionGuideline.saltAndMineralText} / ${nutritionGuideline.waterText} / ${nutritionGuideline.traceMineralText}`,
          promptOverride,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "解析に失敗しました");

      if (json.status === "success") {
        const { dishes: normalizedDishes, total_nutrition: normalizedTotal } = normalizeAndRecalculate(
          json.dishes,
          json.total_nutrition
        );
        const enrichedJson = {
          ...json,
          meta: {
            ...(json.meta || {}),
            analyzed_with_label: Boolean(labelImageData),
          },
          dishes: normalizedDishes,
          total_nutrition: normalizedTotal,
        };
        setResult(enrichedJson);

        const now = new Date();
        const todayKey = getTodayDateKey(now);
        const mealTitleBase =
          normalizedDishes.length > 0
            ? normalizedDishes
                .map((d) => d.name)
                .filter(Boolean)
                .join("・")
            : "食事記録";
        const mealTitle = labelImageData ? `${mealTitleBase}（成分表示確認済）` : mealTitleBase;

        const entryId = `${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`;
        const newEntry = {
          id: entryId,
          createdAt: now.toISOString(),
          dateKey: todayKey,
          title: mealTitle,
          memberName: memberName || "",
          categoryBadge: `${memberName ? `${memberName}・` : ""}${nutritionGuideline.badge}`,
          thumbnailUrl: primaryImg?.thumbnailUrl || null,
          total_nutrition: normalizedTotal,
          dishes: normalizedDishes,
          overall_summary: enrichedJson.evaluation?.overall_summary || "",
          rawResult: enrichedJson,
        };

        setLatestHistoryId(entryId);
        const updatedHistory = [newEntry, ...mealHistory].slice(0, MAX_HISTORY_ITEMS);
        persistMealHistory(updatedHistory);
        setSelectedHistoryDate(todayKey);
      } else {
        setResult(json);
      }
    } catch (err) {
      setErrorMsg(err.message || "通信エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  // ② 家にある食材の写真から献立提案
  const handleFridgeFileChange = async (e) => {
    const file = e?.target?.files?.[0];
    if (!file && !fridgeImageData) return;

    setFridgeError("");
    setSelectedRecipeIndex(null);
    setRecipeDetailsMap({});
    try {
      let currentImg = fridgeImageData;
      if (file) {
        currentImg = await compressImageToBase64(file);
        setFridgeImageData(currentImg);
      }

      setFridgeLoading(true);
      const focusPoints = buildPriorityFocusList(detail, fridgeNotes, category, false);
      const conditionSummary = `${memberName || "対象者"}（${nutritionGuideline.badge}・${genderLabel}・基準体重${bodyMetrics.activeWeight}kg） / ${nutritionGuideline.energyText} / ${nutritionGuideline.proteinText} / ${nutritionGuideline.saltAndMineralText} / ${nutritionGuideline.waterText} / ${nutritionGuideline.traceMineralText}`;

      const promptOverride = [
        `あなたは日本の臨床経験豊富な管理栄養士です。写真に写っている家にある食材を読み取り、対象者（${conditionSummary}）の体調管理・塩分・カリウム・リン・水分・エネルギー目標に配慮したおすすめ料理を3〜4品提案してください。`,
        focusPoints.length > 0 ? `【特に重視する検査値・体調ポイント】\n- ${focusPoints.join("\n- ")}` : "",
        `【リン・加工食品に関する注意】リン酸塩などの無機リンは吸収率が高いため、加工食品を多用しない組み立てや原材料表示の確認にも配慮してください。`,
        `必ず次のJSON形式のみで返答してください：{"detected_ingredients":["食材1","食材2"],"suggestions":[{"title":"料理名","cook_time":"約15分","used_ingredients":["使う食材1","使う食材2"],"extra_seasonings":["醤油小さじ1","生姜"],"nutrition_point":"減塩・カリウム調整・栄養面のポイント","estimated_per_serving":{"energy_kcal":300,"protein_g":18.0,"salt_g":1.4,"potassium_mg":450,"phosphorus_mg":180,"water_ml":150}}]}`,
      ]
        .filter(Boolean)
        .join("\n");

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "fridge_suggest",
          imageBase64: currentImg.base64,
          mimeType: currentImg.mimeType,
          category,
          ckdStage: category === "保存期CKD" ? ckdStage : null,
          ageGroup: ageGroupLabel,
          gender: genderLabel,
          month,
          detail: `${conditionSummary} / ${detail || ""}`,
          priorityFocus: focusPoints,
          notes: fridgeNotes,
          promptOverride,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "食材の読み取りに失敗しました");

      if (Array.isArray(json.suggestions) && json.suggestions.length > 0) {
        setDetectedIngredients(Array.isArray(json.detected_ingredients) ? json.detected_ingredients : []);
        setSuggestedRecipes(json.suggestions);
      } else if (Array.isArray(json.dishes) && json.dishes.length > 0) {
        setDetectedIngredients(json.dishes.map((d) => d.name).filter(Boolean));
        setSuggestedRecipes([
          {
            title: `${json.dishes.map((d) => d.name).slice(0, 2).join("と")}の減塩バランスおかず`,
            cook_time: "約15分",
            used_ingredients: json.dishes.map((d) => d.name).filter(Boolean),
            extra_seasonings: ["だし汁", "減塩醤油", "香味野菜・レモン"],
            nutrition_point: json.evaluation?.overall_summary || nutritionGuideline.clinicalNote,
            estimated_per_serving: json.total_nutrition || {},
          },
        ]);
      } else {
        throw new Error("食材からおすすめ料理を作成できませんでした。別の角度でもう一度お試しください。");
      }
    } catch (err) {
      setFridgeError(err.message || "通信エラーが発生しました");
    } finally {
      setFridgeLoading(false);
    }
  };

  // ③ 提案料理を選んだときの作り方表示
  const handleSelectSuggestedRecipe = async (idx) => {
    if (selectedRecipeIndex === idx) {
      setSelectedRecipeIndex(null);
      return;
    }
    setSelectedRecipeIndex(idx);

    if (recipeDetailsMap[idx]) return;

    const recipe = suggestedRecipes[idx];
    if (!recipe) return;

    setRecipeDetailLoading(true);
    try {
      const focusPoints = buildPriorityFocusList(detail, fridgeNotes, category, false);
      const conditionSummary = `${memberName || "対象者"}（${nutritionGuideline.badge}・${genderLabel}） / ${nutritionGuideline.saltAndMineralText} / ${nutritionGuideline.waterText} / ${nutritionGuideline.traceMineralText}`;

      const promptOverride = [
        `あなたは日本の管理栄養士です。料理「${recipe.title}」（使用食材：${(recipe.used_ingredients || []).join("、")}）の1人分の作り方を、対象者（${conditionSummary}）向けにわかりやすく教えてください。`,
        focusPoints.length > 0 ? `【特に重視する検査値・体調ポイント】\n- ${focusPoints.join("\n- ")}` : "",
        `透析・保存期CKDの場合は下ゆで・水さらし・減塩・水分控えめ・リン酸塩（無機リン）の注意点も入れてください。`,
        `必ず次のJSON形式のみで返答してください：{"title":"${recipe.title}","ingredients_list":["材料1（分量）","材料2（分量）"],"steps":["手順1","手順2","手順3"],"dietitian_tips":"下ごしらえ・減塩・カリウム/リン/水分/貧血配慮のコツ"}`,
      ]
        .filter(Boolean)
        .join("\n");

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "recipe_detail",
          imageBase64: fridgeImageData?.base64 || "",
          mimeType: fridgeImageData?.mimeType || "image/jpeg",
          category,
          ckdStage: category === "保存期CKD" ? ckdStage : null,
          ageGroup: ageGroupLabel,
          gender: genderLabel,
          month,
          detail: `${conditionSummary} / ${detail || ""}`,
          priorityFocus: focusPoints,
          notes: `料理名:${recipe.title} / 使う食材:${(recipe.used_ingredients || []).join("、")}`,
          promptOverride,
        }),
      });

      const json = await res.json();
      if (res.ok && (Array.isArray(json.steps) || Array.isArray(json.ingredients_list))) {
        setRecipeDetailsMap((prev) => ({
          ...prev,
          [idx]: {
            ingredients_list: json.ingredients_list || recipe.used_ingredients || [],
            steps: json.steps || [],
            dietitian_tips: json.dietitian_tips || recipe.nutrition_point || "",
          },
        }));
      } else {
        const fallbackTips =
          json?.evaluation?.actionable_tips?.map((t) => `${t.action}（${t.expected_effect}）`).join(" ／ ") ||
          recipe.nutrition_point ||
          nutritionGuideline.clinicalNote;
        setRecipeDetailsMap((prev) => ({
          ...prev,
          [idx]: {
            ingredients_list: [
              ...(recipe.used_ingredients || []).map((item) => `${item}（適量）`),
              ...(recipe.extra_seasonings || []),
            ],
            steps: [
              "食材を食べやすい大きさに切り、必要に応じて下ゆでや水さらしをしてカリウム・余分な塩分を抑えます。",
              "フライパンまたは鍋で火を通し、だしや香味野菜・香辛料の風味を活かして少量の調味料で仕上げます。",
              "汁気は残さず盛り付けると、減塩と水分管理の両方につながります。",
            ],
            dietitian_tips: fallbackTips,
          },
        }));
      }
    } catch {
      setRecipeDetailsMap((prev) => ({
        ...prev,
        [idx]: {
          ingredients_list: [
            ...(recipe.used_ingredients || []).map((item) => `${item}（適量）`),
            ...(recipe.extra_seasonings || []),
          ],
          steps: [
            "食材を食べやすい大きさに切ります（カリウム制限がある場合は水にさらすか下ゆでします）。",
            "だしや香辛料・お酢・柑橘などを活用して、少量の調味料で調理します。",
            "皿に盛り付けて完成です。",
          ],
          dietitian_tips: recipe.nutrition_point || nutritionGuideline.clinicalNote,
        },
      }));
    } finally {
      setRecipeDetailLoading(false);
    }
  };

  const exerciseOfDay = SLOW_EXERCISES[(month + Math.round(bodyMetrics.activeWeight)) % SLOW_EXERCISES.length];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 pb-12">
      <header className="sticky top-0 z-10 bg-teal-600 text-white px-4 py-3 shadow-sm">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-[11px] text-teal-100">一家族に一人、管理栄養士がいる</p>
            <h1 className="text-lg font-bold tracking-tight">うちの管理栄養士</h1>
          </div>
          <label className="flex items-center gap-1 bg-teal-700/80 px-2.5 py-1.5 rounded-lg text-xs">
            <Calendar className="w-3.5 h-3.5" />
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="bg-transparent font-medium focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={m} className="text-stone-900">
                  {m}月
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-4 space-y-4">
        <InstallGuide />
        <a
          href="https://muse.ai/s/han-fang-yang-sheng-pezi-shi-zuo-az6xixgxpxqxcxm9xw/Wv__PreNnRMrFA-41YknlgWPF8icPPaySbFUIqKm5OQ"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-2xl px-4 py-3 shadow-sm"
        >
          <span className="text-base font-bold text-emerald-800">{month}月の養生を見る</span>
          <span className="text-sm text-emerald-700">漢方養生ページへ →</span>
        </a>

        {/* 家族プロフィール切り替え＆設定 */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-teal-600 text-white text-base font-bold px-3.5 py-2 rounded-full">
              <Users className="w-4 h-4" />
              現在の対象者：{memberName || "家族メンバー"}
            </span>
            <span className="inline-flex items-center bg-teal-50 border border-teal-200 text-teal-800 text-sm font-bold px-3 py-1.5 rounded-full">
              {category === "保存期CKD" ? `保存期CKD ${ckdStage}` : category}
            </span>
          </div>

          <label className="block">
            <span className="block text-xs text-stone-500 mb-1">対象者を切り替える（タップして選ぶ）</span>
            <select
              value={activeProfileId}
              onChange={(e) => {
                const profile = familyProfiles.find((item) => item.id === e.target.value);
                if (profile) handleSelectProfile(profile);
              }}
              className="w-full rounded-xl border-2 border-teal-600 bg-white px-4 py-3 text-base font-bold text-stone-800 focus:outline-none"
            >
              {familyProfiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name}（{profile.category === "保存期CKD" ? `CKD ${profile.ckdStage}` : profile.category}）
                </option>
              ))}
            </select>
          </label>

          {/* 1日の残り枠 */}
          <div className="bg-teal-50/70 border border-teal-200/70 rounded-xl px-3 py-2.5">
            {todayHistoryEntries.length === 0 ? (
              <p className="text-sm text-stone-500">今日はまだ記録がありません</p>
            ) : (
              <p className="text-base leading-relaxed text-stone-800">
                <span className="font-bold text-teal-900">今日あと：</span>
                {remainingTodayItems.map((item, idx) => (
                  <span key={item.key}>
                    {idx > 0 && <span className="text-stone-400"> ／ </span>}
                    {item.remaining >= 0 ? (
                      <span>
                        {item.label}{" "}
                        <strong className="text-teal-800">
                          {item.remaining.toFixed(item.decimals)}
                          {item.unit}
                        </strong>
                        まで
                      </span>
                    ) : (
                      <span className="font-bold text-rose-600">
                        {item.label} {Math.abs(item.remaining).toFixed(item.decimals)}
                        {item.unit}オーバー
                      </span>
                    )}
                  </span>
                ))}
              </p>
            )}
          </div>

          {profileSavedNotice && (
            <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              {profileSavedNotice}
            </p>
          )}

          <button
            type="button"
            aria-expanded={isDetailSettingsOpen}
            onClick={() => setIsDetailSettingsOpen((prev) => !prev)}
            className="w-full flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 font-bold text-base py-3 rounded-xl"
          >
            {isDetailSettingsOpen ? "詳細設定を閉じる" : "詳細設定を開く"}
            {isDetailSettingsOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>

          {isDetailSettingsOpen && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-stone-700 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-teal-600" />
                  家族メンバー切り替え・設定
                </h2>
                <button
                  type="button"
                  onClick={() => setIsAddingMember((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-sm font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3 py-2 rounded-lg"
                >
                  <UserPlus className="w-4 h-4" />
                  家族を追加
                </button>
              </div>

          {isAddingMember && (
            <form
              onSubmit={handleAddFamilyMember}
              className="bg-teal-50/70 border border-teal-200 rounded-xl p-2.5 flex items-center gap-2"
            >
              <input
                type="text"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder="例：おばあちゃん、長男"
                className="flex-1 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
              >
                追加
              </button>
            </form>
          )}

          {familyProfiles.length > 1 && (
            <button
              type="button"
              onClick={() => handleDeleteProfile(activeProfileId)}
              className="inline-flex items-center gap-1 text-sm font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2 rounded-lg"
            >
              <Trash2 className="w-4 h-4" />
              選択中のメンバー（{memberName}）を削除
            </button>
          )}

          <div className="flex items-center gap-2">
            <div className="flex-1">
              <label className="block text-[11px] text-stone-500 mb-0.5">選択中のメンバー名</label>
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="例：自分、お父さん"
                className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveCurrentToProfile}
              className="mt-4 inline-flex items-center gap-1 bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold px-3 py-2 rounded-lg shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              設定を保存
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {["透析患者", "保存期CKD", "一般"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                  category === item
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-stone-50 text-stone-700 border-stone-200"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {category === "透析患者" && (
            <div className="bg-sky-50/90 rounded-xl p-2.5 border border-sky-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-sky-900 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-sky-600" />
                  1日の水分管理（自尿 ＋ 500mL）
                </span>
                <span className="text-xs font-bold text-sky-950">
                  1日飲水目安：{dailyWaterLimitMl} mL（食事の水分は別枠）
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <label className="text-sky-900 shrink-0">1日の自尿量：</label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={urineOutputMl}
                  onChange={(e) => setUrineOutputMl(e.target.value)}
                  placeholder="0"
                  className="w-24 rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-right font-bold"
                />
                <span className="text-sky-900">mL（無尿なら0）</span>
              </div>
            </div>
          )}

          {category === "保存期CKD" && (
            <div className="bg-stone-50 rounded-xl p-2.5 border border-stone-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-stone-600">CKDステージ（GFR区分）</span>
                <span className="text-[10px] text-teal-700 font-medium">2026年食事療法基準対応</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {CKD_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setCkdStage(st.id)}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                      ckdStage === st.id
                        ? "bg-teal-600 text-white border-teal-600"
                        : "bg-white text-stone-700 border-stone-200"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="block text-[11px] text-stone-500 mb-1">年齢区分（フレイル・低栄養予防の考慮）</span>
            <div className="grid grid-cols-3 gap-2">
              {AGE_GROUPS.map((ag) => (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => setAgeGroup(ag.id)}
                  className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition ${
                    ageGroup === ag.id
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-stone-50 text-stone-700 border-stone-200"
                  }`}
                >
                  {ag.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div>
              <label className="block text-stone-500 mb-1">性別</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5"
              >
                <option value="male">男性</option>
                <option value="female">女性</option>
                <option value="unspecified">指定なし</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-500 mb-1">活動レベル</label>
              <select
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
                className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5"
              >
                <option value="low">低い（座りがち）</option>
                <option value="normal">ふつう</option>
                <option value="high">高い（よく動く）</option>
              </select>
            </div>
            <div>
              <label className="block text-stone-500 mb-1">身長 (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="165"
                className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-stone-500 mb-1">体重 (kg)</label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder={`${bodyMetrics.standardWeight}`}
                className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5"
              />
            </div>
            <div className="bg-stone-50 rounded-lg p-2 flex flex-col justify-center">
              <span className="text-[11px] text-stone-500">BMI / 標準体重</span>
              <span className="font-bold text-stone-800">
                {bodyMetrics.bmi ? `${bodyMetrics.bmi} (${bodyMetrics.bmiLabel})` : `標準 ${bodyMetrics.standardWeight}kg`}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs text-stone-500 mb-1">
              検査値・貧血・補足（例：P高め、K高め、貧血ぎみ、散歩毎日30分）
            </label>
            <input
              type="text"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="指定なし"
              className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
            />
            {priorityFocusPoints.length > 0 && (
              <p className="text-[10px] text-teal-800 bg-teal-50 border border-teal-100 rounded-lg px-2.5 py-1 mt-1.5">
                AIへ重点伝達：{priorityFocusPoints.length}件の注目ポイントを連携します
              </p>
            )}
          </div>

          <div className="bg-teal-50/90 border border-teal-200/80 rounded-xl p-3 space-y-1.5 text-xs text-teal-950">
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-900">
                {memberName ? `${memberName}：` : ""}栄養指標の目安（{nutritionGuideline.badge}）
              </span>
              <span className="text-[11px] text-teal-700">
                基準体重 {bodyMetrics.activeWeight}kg{bodyMetrics.isDefaultWeight ? "（標準）" : ""}
              </span>
            </div>
            <ul className="space-y-1 text-[11px] leading-relaxed">
              <li>・<span className="font-semibold">エネルギー：</span>{nutritionGuideline.energyText}</li>
              <li>・<span className="font-semibold">たんぱく質：</span>{nutritionGuideline.proteinText}</li>
              <li>・<span className="font-semibold">食塩・リン・カリウム：</span>{nutritionGuideline.saltAndMineralText}</li>
              {category === "透析患者" && (
                <li>・<span className="font-semibold">水分：</span>{nutritionGuideline.waterText}</li>
              )}
              <li>・<span className="font-semibold">鉄・亜鉛：</span>{nutritionGuideline.traceMineralText}</li>
            </ul>
            <p className="text-[11px] text-teal-900/90 bg-white/75 rounded-lg px-2.5 py-1.5 leading-relaxed">
              {nutritionGuideline.clinicalNote}
            </p>
          </div>
            </div>
          )}
        </section>

        {/* モード切り替えタブ */}
        <div className="grid grid-cols-2 gap-2 bg-stone-200/70 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveMode("meal")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition ${
              activeMode === "meal"
                ? "bg-white text-teal-800 shadow-sm"
                : "text-stone-600 hover:text-stone-800"
            }`}
          >
            <Utensils className="w-4 h-4" />
            ① 食べた食事を記録・分析
          </button>
          <button
            type="button"
            onClick={() => setActiveMode("fridge")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition ${
              activeMode === "fridge"
                ? "bg-white text-teal-800 shadow-sm"
                : "text-stone-600 hover:text-stone-800"
            }`}
          >
            <Refrigerator className="w-4 h-4" />
            ② 食材から献立＆作り方提案
          </button>
        </div>

        {/* ============================================================
            ① 食べた食事を記録・栄養分析モード（料理＋原材料ラベル2枚対応）
           ============================================================ */}
        {activeMode === "meal" && (
          <>
            <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-3.5">
              <div>
                <label className="block text-xs text-stone-500 mb-1">食事の補足（残した量・一緒に飲んだお茶の量・加工品など）</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="例：汁物は半分残しました／お茶をコップ1杯飲みました"
                  className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
                />
              </div>

              {/* よく食べるもの（ワンタップ記録） */}
              {favorites.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-amber-500" />
                      よく食べるもの（タップで今日に記録）
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingFavorites((prev) => !prev)}
                      className="text-xs font-bold text-stone-500 bg-stone-100 hover:bg-stone-200 border border-stone-200 px-2.5 py-1.5 rounded-lg"
                    >
                      {isEditingFavorites ? "整理を終わる" : "整理"}
                    </button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                    {favorites.map((favorite) => (
                      <span
                        key={favorite.title}
                        className="inline-flex items-center shrink-0 rounded-full border-2 border-amber-400 bg-amber-50 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => handleRecordFavorite(favorite)}
                          className="px-4 py-2.5 text-base font-bold text-stone-800 text-left"
                        >
                          {favorite.title}
                          <span className="ml-1.5 text-xs font-normal text-stone-500">
                            {favorite.total_nutrition?.energy_kcal ?? "—"}kcal
                          </span>
                        </button>
                        {isEditingFavorites && (
                          <button
                            type="button"
                            onClick={() => handleDeleteFavorite(favorite.title)}
                            title={`${favorite.title}を削除`}
                            className="px-3 py-2.5 text-rose-600 bg-rose-50 border-l border-amber-300"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  {favoriteNotice && (
                    <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                      {favoriteNotice}
                    </p>
                  )}
                </div>
              )}

              {/* Hidden file inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleSelectDishPhoto}
              />
              <input
                ref={albumInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleSelectDishPhoto}
              />
              <input
                ref={labelCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleSelectLabelPhoto}
              />
              <input
                ref={labelAlbumInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleSelectLabelPhoto}
              />

              {/* 1枚目：料理写真枠 */}
              <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-teal-600" />
                    1枚目：料理・弁当の写真
                  </span>
                  {imageData && (
                    <button
                      type="button"
                      onClick={() => setImageData(null)}
                      className="text-[11px] text-stone-500 hover:text-rose-600 inline-flex items-center gap-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      写真を消す
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold py-3.5 rounded-xl text-base shadow-sm"
                  >
                    <Camera className="w-5 h-5" />
                    料理写真を撮る
                  </button>
                  <button
                    type="button"
                    onClick={() => albumInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 bg-white hover:bg-stone-50 text-teal-700 border-2 border-teal-600 font-bold py-3.5 rounded-xl text-base shadow-sm"
                  >
                    <ImageIcon className="w-5 h-5" />
                    アルバム
                  </button>
                </div>

                {imageData && (
                  <img
                    src={imageData.previewUrl}
                    alt="料理の写真"
                    className="w-full max-h-52 object-cover rounded-xl border border-stone-200"
                  />
                )}
              </div>

              {/* 2枚目：原材料・栄養成分ラベル写真枠 */}
              <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-amber-600" />
                    2枚目：原材料・成分表示ラベル（任意・無機リン対策）
                  </span>
                  {labelImageData && (
                    <button
                      type="button"
                      onClick={() => setLabelImageData(null)}
                      className="text-[11px] text-stone-500 hover:text-rose-600 inline-flex items-center gap-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      ラベルを消す
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-amber-900/85 leading-relaxed">
                  コンビニ弁当や加工品の裏面の「原材料名・栄養成分表示」を一緒に撮ると、吸収率の高い<strong>リン酸塩などの添加物（無機リン）</strong>や塩分もあわせて判定します。
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => labelCameraInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white font-bold py-3.5 rounded-xl text-base shadow-sm"
                  >
                    <Camera className="w-5 h-5" />
                    ラベルを撮る
                  </button>
                  <button
                    type="button"
                    onClick={() => labelAlbumInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 bg-white hover:bg-stone-50 text-amber-700 border-2 border-amber-600 font-bold py-3.5 rounded-xl text-base shadow-sm"
                  >
                    <ImageIcon className="w-5 h-5" />
                    アルバム
                  </button>
                </div>

                {labelImageData && (
                  <img
                    src={labelImageData.previewUrl}
                    alt="原材料・成分表示ラベルの写真"
                    className="w-full max-h-48 object-cover rounded-xl border border-amber-300"
                  />
                )}
              </div>

              {/* 2枚同時または1枚での解析実行ボタン */}
              {(imageData || labelImageData) && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleAnalyzeMealAndLabel()}
                  className="w-full flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  {loading
                    ? "管理栄養士が分析中..."
                    : imageData && labelImageData
                      ? `${memberName ? `${memberName}の` : ""}料理＋原材料ラベルを2枚同時解析する`
                      : `${memberName ? `${memberName}の` : ""}この写真で栄養相談する`}
                </button>
              )}

              {errorMsg && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
                  {errorMsg}
                </p>
              )}
            </section>

            {/* 解析結果 */}
            {result && result.status === "needs_clarification" && (
              <section className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
                <p className="text-sm font-bold text-amber-900">管理栄養士からの確認</p>
                <p className="text-sm text-amber-950">{result.clarification_question}</p>
                <input
                  type="text"
                  value={clarificationAnswer}
                  onChange={(e) => setClarificationAnswer(e.target.value)}
                  placeholder="例：大皿の1/4くらいを食べました"
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => handleAnalyzeMealAndLabel(clarificationAnswer)}
                  className="bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
                >
                  この内容で再解析する
                </button>
              </section>
            )}

            {result && result.status === "success" && (
              <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-stone-500">
                    {result.meta?.disclaimer || "写真からの推定目安です。主治医・担当管理栄養士の指示を優先してください。"}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    {result.meta?.analyzed_with_label && (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                        成分表示照合済
                      </span>
                    )}
                    {result.meta?.is_corrected && (
                      <span className="text-[10px] font-bold bg-stone-200 text-stone-800 px-2 py-0.5 rounded-full">
                        食材訂正反映済
                      </span>
                    )}
                  </div>
                </div>

                {/* 原材料・添加物（無機リン）チェック結果表示 */}
                {result.label_analysis && (result.label_analysis.has_label || result.label_analysis.summary) && (
                  <div className="bg-amber-50 border border-amber-300/80 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-950 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        原材料・添加物（無機リン）チェック
                      </span>
                      {result.label_analysis.inorganic_phosphorus_risk && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            /高/.test(result.label_analysis.inorganic_phosphorus_risk)
                              ? "bg-rose-600 text-white"
                              : /中/.test(result.label_analysis.inorganic_phosphorus_risk)
                                ? "bg-amber-500 text-white"
                                : "bg-emerald-600 text-white"
                          }`}
                        >
                          無機リンリスク：{result.label_analysis.inorganic_phosphorus_risk}
                        </span>
                      )}
                    </div>

                    {Array.isArray(result.label_analysis.detected_additives) &&
                      result.label_analysis.detected_additives.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {result.label_analysis.detected_additives.map((add, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] font-semibold bg-white border border-amber-300 text-amber-950 px-2 py-0.5 rounded-full"
                            >
                              {add}
                            </span>
                          ))}
                        </div>
                      )}

                    {result.label_analysis.nutrition_label_read && (
                      <p className="text-[11px] text-stone-700 bg-white/80 rounded-lg px-2.5 py-1.5 border border-amber-200/70">
                        <span className="font-bold">成分表示の読み取り：</span>
                        {result.label_analysis.nutrition_label_read}
                      </p>
                    )}

                    {result.label_analysis.summary && (
                      <p className="text-amber-950 leading-relaxed">{result.label_analysis.summary}</p>
                    )}
                  </div>
                )}

                <div className="bg-teal-50/70 rounded-xl p-3 space-y-2">
                  <h2 className="text-sm font-bold text-teal-900">
                    {memberName ? `${memberName}の` : ""}今回の食事の総合評価
                  </h2>
                  <p className="text-sm text-stone-800 leading-relaxed">{result.evaluation?.overall_summary}</p>
                  {calorieGuidanceComment && (
                    <p className="text-xs text-teal-950 bg-white/80 rounded-lg p-2.5 leading-relaxed border border-teal-100">
                      <span className="font-bold">個別栄養指標コメント：</span>
                      {calorieGuidanceComment}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleRegisterFavorite}
                    className="w-full flex items-center justify-center gap-2 bg-white hover:bg-amber-50 text-amber-700 border-2 border-amber-400 font-bold py-3.5 rounded-xl text-base shadow-sm"
                  >
                    <Star className="w-5 h-5" />
                    よく食べるものに登録
                  </button>
                  {registerNotice && (
                    <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                      {registerNotice}
                    </p>
                  )}
                </div>

                {(() => {
                  const dishText = (result.dishes || []).map((d) => d.name).join(" ");
                  const tags = [];
                  if ((result.total_nutrition?.salt_g ?? 0) >= 2.5) tags.push("salty");
                  if (/揚|フライ|天ぷら|唐揚|とんかつ|コロッケ/.test(dishText)) tags.push("fried");
                  if (/甘|デザート|ケーキ|アイス|プリン|チョコ|菓子/.test(dishText)) tags.push("sweet");
                  if (/刺身|生野菜|サラダ|冷奴|冷やし/.test(dishText)) tags.push("raw");
                  if (/牛肉|豚肉|鶏肉|焼肉|ステーキ|ハンバーグ|生姜焼き/.test(dishText)) tags.push("meat");
                  if (/ラーメン|うどん|そば|パスタ|丼|パン|チャーハン|カレー/.test(dishText)) tags.push("carb");
                  const tagParam = (tags.length ? tags.slice(0, 3) : ["balanced"]).join(",");
                  return (
                    <a
                      href={`https://muse.ai/s/han-fang-yang-sheng-pezi-shi-zuo-az6xixgxpxqxcxm9xw/Wv__PreNnRMrFA-41YknlgWPF8icPPaySbFUIqKm5OQ?from=meal&tags=${tagParam}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-2xl px-4 py-3.5 shadow-sm"
                    >
                      <span className="text-base font-bold text-emerald-800">この食事に合う養生を見る</span>
                      <span className="text-sm text-emerald-700">漢方養生ページへ →</span>
                    </a>
                  );
                })()}

                {result.total_nutrition && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-stone-700">1食目安に対する割合・ゲージ</h3>
                      <span className="text-[10px] text-stone-500">※1日目安の1/3基準と比較</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(showAllNutrients ? nutrientGaugeItems : nutrientGaugeItems.filter((item) => ["energy", "protein", "salt", "phosphorus", "water"].includes(item.key))).map((item) => (
                        <div
                          key={item.key}
                          className="bg-stone-50 border border-stone-200/70 rounded-xl p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-stone-800">{item.label}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${item.evalInfo.badgeClass}`}>
                              {item.evalInfo.percent !== null ? `${item.evalInfo.percent}%・${item.evalInfo.statusLabel}` : item.evalInfo.statusLabel}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between text-[11px] text-stone-600">
                            <span>
                              <strong className="text-stone-900 text-xs">{item.value ?? "—"}</strong> {item.unit}
                            </span>
                            <span className="text-[10px] text-stone-500">
                              目安 {item.target} {item.unit}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${item.evalInfo.barClass}`}
                              style={{ width: `${item.evalInfo.barWidth}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  aria-expanded={showAllNutrients}
                  onClick={() => setShowAllNutrients((prev) => !prev)}
                  className="w-full flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 font-bold text-base py-3 rounded-xl"
                >
                  {showAllNutrients ? "主要な指標だけ表示" : "すべて表示（鉄・亜鉛・カリウム・料理ごとの詳細）"}
                  {showAllNutrients ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>

                {showAllNutrients && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-stone-700">料理・食材ごとの目安</h3>
                    <button
                      type="button"
                      onClick={() => setIsEditingDishes((prev) => !prev)}
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${
                        isEditingDishes
                          ? "bg-amber-500 text-white border-amber-500"
                          : "bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200"
                      }`}
                    >
                      <Pencil className="w-3 h-3" />
                      {isEditingDishes ? "訂正を完了" : "食材・量を訂正"}
                    </button>
                  </div>

                  {Array.isArray(result.dishes) && result.dishes.length > 0 ? (
                    <div className="space-y-1.5">
                      {result.dishes.map((d, i) => (
                        <div key={i} className="bg-stone-50 border border-stone-200/70 rounded-xl px-3 py-2 text-xs space-y-2">
                          {!isEditingDishes ? (
                            <div className="flex justify-between items-center gap-2">
                              <div>
                                <span className="font-bold text-stone-800">{d.name}</span>
                                <span className="text-stone-500 ml-2">({d.estimated_amount_g}g)</span>
                              </div>
                              <div className="text-stone-600 text-right">
                                <div>
                                  {d.nutrition?.energy_kcal}kcal / 塩分{d.nutrition?.salt_g}g
                                  {category === "透析患者" && (
                                    <span className="text-sky-700 font-semibold">
                                      {" "}
                                      / 水分{d.nutrition?.water_ml ?? estimateDishWaterMl(d)}mL
                                    </span>
                                  )}
                                </div>
                                {(d.nutrition?.iron_mg !== undefined || d.nutrition?.zinc_mg !== undefined) && (
                                  <div className="text-[10px] text-stone-500">
                                    {d.nutrition?.iron_mg !== undefined ? `鉄 ${d.nutrition.iron_mg}mg` : ""}
                                    {d.nutrition?.iron_mg !== undefined && d.nutrition?.zinc_mg !== undefined ? " / " : ""}
                                    {d.nutrition?.zinc_mg !== undefined ? `亜鉛 ${d.nutrition.zinc_mg}mg` : ""}
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={d.name || ""}
                                  onChange={(e) => handleDishNameChange(i, e.target.value)}
                                  placeholder="料理・食材名"
                                  className="flex-1 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-bold"
                                />
                                <input
                                  type="number"
                                  min="0"
                                  step="5"
                                  value={d.estimated_amount_g ?? ""}
                                  onChange={(e) => handleDishAmountChange(i, e.target.value)}
                                  className="w-20 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs text-right"
                                />
                                <span className="text-stone-500">g</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDish(i)}
                                  title="この料理を削除"
                                  className="p-1 text-stone-400 hover:text-rose-600 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="text-[10px] text-stone-500 flex flex-wrap justify-between gap-1">
                                <span>
                                  {d.nutrition?.energy_kcal}kcal / たんぱく質{d.nutrition?.protein_g}g / 塩分{d.nutrition?.salt_g}g / 水分約{d.nutrition?.water_ml ?? estimateDishWaterMl(d)}mL
                                </span>
                                <span>
                                  K {d.nutrition?.potassium_mg}mg / P {d.nutrition?.phosphorus_mg}mg / 鉄{d.nutrition?.iron_mg}mg / 亜鉛{d.nutrition?.zinc_mg}mg
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500 bg-stone-50 rounded-xl p-2.5">
                      料理データがありません。「食材・量を訂正」から追加できます。
                    </p>
                  )}

                  {isEditingDishes && (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 space-y-2 text-xs">
                      <p className="font-bold text-amber-950">見落とし・追加の食材や料理を足す</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <select
                          value={selectedPresetIdx}
                          onChange={(e) => {
                            const idx = Number(e.target.value);
                            setSelectedPresetIdx(idx);
                            setCustomDishAmountG(String(FOOD_PRESETS_PER_100G[idx]?.defaultAmountG || 100));
                          }}
                          className="rounded-lg border border-amber-300 bg-white px-2 py-1.5 text-xs"
                        >
                          {FOOD_PRESETS_PER_100G.map((p, idx) => (
                            <option key={p.label} value={idx}>
                              目安：{p.label}（標準{p.defaultAmountG}g）
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={customDishName}
                          onChange={(e) => setCustomDishName(e.target.value)}
                          placeholder="料理・食材名（空欄なら目安名）"
                          className="rounded-lg border border-amber-300 bg-white px-2 py-1.5 text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="10"
                          step="10"
                          value={customDishAmountG}
                          onChange={(e) => setCustomDishAmountG(e.target.value)}
                          className="w-24 rounded-lg border border-amber-300 bg-white px-2 py-1.5 text-xs text-right"
                        />
                        <span className="text-stone-600">g</span>
                        <button
                          type="button"
                          onClick={handleAddPresetDish}
                          className="ml-auto inline-flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          追加して再計算
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                )}

                {Array.isArray(result.evaluation?.good_points) && result.evaluation.good_points.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-emerald-700">良い点</h3>
                    {result.evaluation.good_points.map((gp, i) => (
                      <p key={i} className="text-xs text-stone-700 bg-emerald-50/70 rounded-xl p-2.5">
                        <span className="font-bold">{gp.title}：</span>
                        {gp.detail}
                      </p>
                    ))}
                  </div>
                )}

                {Array.isArray(result.evaluation?.caution_points) && result.evaluation.caution_points.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-amber-800">気をつけたい点</h3>
                    {result.evaluation.caution_points.map((cp, i) => (
                      <p key={i} className="text-xs text-stone-700 bg-amber-50/80 rounded-xl p-2.5">
                        <span className="font-bold">【{cp.target_dish}】</span>
                        {cp.detail}
                      </p>
                    ))}
                  </div>
                )}

                {Array.isArray(result.evaluation?.actionable_tips) && result.evaluation.actionable_tips.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-teal-800">おすすめのちょい工夫</h3>
                    {result.evaluation.actionable_tips.map((tip, i) => (
                      <p key={i} className="text-xs text-stone-700 bg-teal-50/70 rounded-xl p-2.5">
                        <span className="font-bold">{tip.action}</span>（{tip.expected_effect}）
                      </p>
                    ))}
                  </div>
                )}

                {result.evaluation?.warm_closing_message && (
                  <p className="text-sm text-stone-800 font-medium pt-1">
                    {result.evaluation.warm_closing_message}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => handleSaveToCalendar(result, targetContext)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
                >
                  <Calendar size={16} />
                  <span>食事記録カレンダーに保存</span>
                </button>
              </section>
            )}

            <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-stone-800 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-teal-600" />
                  食事履歴と1日の合算
                </h2>
                <select
                  value={selectedHistoryDate}
                  onChange={(e) => setSelectedHistoryDate(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700"
                >
                  {availableHistoryDates.map((dateStr) => (
                    <option key={dateStr} value={dateStr}>
                      {dateStr === getTodayDateKey() ? `${dateStr}（今日）` : dateStr}
                    </option>
                  ))}
                </select>
              </div>

              {mealHistory.length > 0 && (
                <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3 space-y-2">
                  <p className="text-xs font-bold text-stone-700">履歴の書き出し・月ごと削除</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={exportMonth}
                      onChange={(e) => setExportMonth(e.target.value)}
                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="all">全期間</option>
                      {historyMonths.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleExportHistoryHtml}
                      className="rounded-lg bg-teal-700 text-white text-xs font-bold px-3 py-1.5"
                    >
                      写真つきで保存
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteHistoryMonth}
                      disabled={exportMonth === "all"}
                      className="rounded-lg border border-rose-300 text-rose-700 text-xs font-bold px-3 py-1.5 disabled:opacity-40"
                    >
                      この月を削除
                    </button>
                  </div>
                  <p className="text-[10px] text-stone-500">
                    保存したファイルは「ダウンロード」に入ります。ファイルアプリでUSBメモリへ移動できます。削除は書き出しが済んでからどうぞ。
                  </p>
                </div>
              )}

              {filteredDayHistory.length === 0 ? (
                <p className="text-xs text-stone-500 bg-stone-50 rounded-xl p-3 text-center">
                  この日の食事記録はまだありません。写真を解析すると自動でここに記録されます。
                </p>
              ) : (
                <div className="space-y-3">
                  {category === "透析患者" && dailyWaterLimitMl !== null && (
                    <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-sky-950 flex items-center gap-1">
                          <Droplets className="w-4 h-4 text-sky-600" />
                          1日の水分バランス
                        </span>
                        <span className="text-[11px] font-bold text-sky-900">
                          飲水目安 {dailyWaterLimitMl} mL（自尿{parsedUrineMl}＋500）
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                        <div className="bg-white/90 rounded-lg p-2 border border-sky-100">
                          <span className="block text-[10px] text-stone-500">食事から摂った水分</span>
                          <span className="font-bold text-stone-900 text-sm">
                            約 {dailyHistoryTotals.water_ml} mL
                          </span>
                        </div>
                        <div className="rounded-lg p-2 border bg-white/90 border-sky-100">
                          <span className="block text-[10px] text-stone-500">
                            飲み物の目安（食事の水分とは別枠）
                          </span>
                          <span className="font-bold text-sm text-sky-800">
                            1日 約 {dailyWaterLimitMl} mL
                          </span>
                        </div>
                      </div>
                      <p className="text-[10px] text-sky-900/80">
                        ※食事の水分（1日約800〜1,000mLが目安）は飲水目安とは別枠です。薬を飲む水・お茶・氷は飲み物側に含め、透析間の体重増加（中1日3％・中2日5％以内）もあわせて確認してください。
                      </p>
                    </div>
                  )}

                  <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-950">
                        {selectedHistoryDate === getTodayDateKey() ? "今日" : selectedHistoryDate}の合計（{filteredDayHistory.length}食分）
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-800">
                        {dailyHistoryTotals.energy_kcal} / {dailyTargets.energy_kcal} kcal
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(showAllDailyNutrients ? dailyGaugeItems : dailyGaugeItems.filter((item) => ["energy", "protein", "salt", "phosphorus", "water"].includes(item.key))).map((item) => (
                        <div key={item.key} className="bg-white/90 rounded-lg px-2.5 py-1.5 border border-emerald-100 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-stone-700">{item.label}</span>
                            <span className="text-stone-600">
                              <strong className="text-stone-900">{item.value}</strong> / {item.target} {item.unit}
                              {item.evalInfo.percent !== null ? ` (${item.evalInfo.percent}%)` : ""}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${item.evalInfo.barClass}`}
                              style={{ width: `${item.evalInfo.barWidth}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-expanded={showAllDailyNutrients}
                    onClick={() => setShowAllDailyNutrients((prev) => !prev)}
                    className="w-full flex items-center justify-center gap-2 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold text-base py-3 rounded-xl"
                  >
                    {showAllDailyNutrients ? "主要な指標だけ表示" : "すべて表示（鉄・亜鉛・カリウム）"}
                    {showAllDailyNutrients ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>

                  <div className="space-y-2">
                    {filteredDayHistory.map((entry) => {
                      const isExpanded = expandedHistoryId === entry.id;
                      const n = entry.total_nutrition || {};
                      return (
                        <div
                          key={entry.id}
                          className="border border-stone-200/80 rounded-xl p-2.5 bg-stone-50/70 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedHistoryId(isExpanded ? null : entry.id)}
                              className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                            >
                              {entry.thumbnailUrl ? (
                                <img
                                  src={entry.thumbnailUrl}
                                  alt={entry.title}
                                  className="w-11 h-11 rounded-lg object-cover border border-stone-200 shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center text-xs font-bold shrink-0">
                                  食事
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 text-[10px] text-stone-500">
                                  <span>{formatDisplayDateTime(entry.createdAt)}</span>
                                  {entry.categoryBadge && (
                                    <span className="bg-white border border-stone-200 px-1.5 py-0.2 rounded">
                                      {entry.categoryBadge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-bold text-stone-800 truncate">{entry.title}</p>
                                <p className="text-[11px] text-stone-600">
                                  {n.energy_kcal ?? "—"}kcal / たんぱく質{n.protein_g ?? "—"}g / 塩分{n.salt_g ?? "—"}g
                                  {n.water_ml !== undefined ? ` / 水分約${n.water_ml}mL` : ""}
                                </p>
                              </div>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-stone-400 shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteHistoryItem(entry.id)}
                              title="この記録を削除"
                              className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="pt-2 border-t border-stone-200/80 space-y-2 text-xs">
                              <div className="grid grid-cols-5 gap-1 text-center text-[10px] bg-white rounded-lg p-2 border border-stone-100">
                                <div>
                                  <span className="text-stone-400 block">カリウム</span>
                                  <span className="font-bold">{n.potassium_mg ?? "—"}mg</span>
                                </div>
                                <div>
                                  <span className="text-stone-400 block">リン</span>
                                  <span className="font-bold">{n.phosphorus_mg ?? "—"}mg</span>
                                </div>
                                <div>
                                  <span className="text-stone-400 block">鉄</span>
                                  <span className="font-bold">{n.iron_mg ?? "—"}mg</span>
                                </div>
                                <div>
                                  <span className="text-stone-400 block">亜鉛</span>
                                  <span className="font-bold">{n.zinc_mg ?? "—"}mg</span>
                                </div>
                                <div>
                                  <span className="text-stone-400 block">水分</span>
                                  <span className="font-bold text-sky-800">{n.water_ml ?? "—"}mL</span>
                                </div>
                              </div>
                              {entry.overall_summary && (
                                <p className="text-[11px] text-stone-700 leading-relaxed bg-white rounded-lg p-2">
                                  {entry.overall_summary}
                                </p>
                              )}
                              {entry.rawResult && (
                                <button
                                  type="button"
                                  onClick={() => handleSaveToCalendar(entry.rawResult, targetContext)}
                                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 hover:underline"
                                >
                                  <Calendar className="w-3.5 h-3.5" />
                                  この記録をGoogleカレンダーに保存
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {activeMode === "fridge" && (
          <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-stone-800 flex items-center gap-1.5">
                <ChefHat className="w-4 h-4 text-teal-600" />
                家にある食材からおすすめ献立＆作り方提案
              </h2>
              <p className="text-xs text-stone-500">
                冷蔵庫の中や使いたい食材を撮ると、{memberName ? `${memberName}の` : ""}体質・検査値・栄養目標に合った料理と作り方を提案します。
              </p>
            </div>

            <div>
              <label className="block text-xs text-stone-500 mb-1">
                リクエスト・補足（例：15分以内で作れるもの、柔らかめ、魚を使いたい）
              </label>
              <input
                type="text"
                value={fridgeNotes}
                onChange={(e) => setFridgeNotes(e.target.value)}
                placeholder="指定なし"
                className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
              />
            </div>

            <input
              ref={fridgeCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFridgeFileChange}
            />
            <input
              ref={fridgeAlbumInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFridgeFileChange}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fridgeCameraInputRef.current?.click()}
                className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold py-3.5 rounded-xl text-base shadow-sm"
              >
                <Camera className="w-5 h-5" />
                食材を撮る
              </button>
              <button
                type="button"
                onClick={() => fridgeAlbumInputRef.current?.click()}
                className="flex items-center justify-center gap-2 bg-white hover:bg-stone-50 text-teal-700 border-2 border-teal-600 font-bold py-3.5 rounded-xl text-base shadow-sm"
              >
                <ImageIcon className="w-5 h-5" />
                アルバム
              </button>
            </div>

            {fridgeImageData && (
              <div className="space-y-2">
                <img
                  src={fridgeImageData.previewUrl}
                  alt="家にある食材"
                  className="w-full max-h-60 object-cover rounded-xl border border-stone-200"
                />
                <button
                  type="button"
                  disabled={fridgeLoading}
                  onClick={() => handleFridgeFileChange({ target: { files: [] } })}
                  className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  {fridgeLoading ? "食材を読み取って献立を考え中..." : "おすすめ料理を提案してもらう"}
                </button>
              </div>
            )}

            {fridgeError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
                {fridgeError}
              </p>
            )}

            {detectedIngredients.length > 0 && (
              <div className="bg-stone-50 rounded-xl p-3 border border-stone-200/70 space-y-1.5">
                <span className="block text-[11px] font-bold text-stone-600">認識した家にある食材</span>
                <div className="flex flex-wrap gap-1.5">
                  {detectedIngredients.map((ing, idx) => (
                    <span
                      key={idx}
                      className="text-xs bg-white border border-stone-200 text-stone-800 px-2.5 py-0.5 rounded-full"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {suggestedRecipes.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-teal-900">
                  おすすめ料理（タップすると作り方を表示します）
                </h3>

                {suggestedRecipes.map((recipe, idx) => {
                  const isOpen = selectedRecipeIndex === idx;
                  const detailData = recipeDetailsMap[idx];
                  const est = recipe.estimated_per_serving || {};

                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border transition overflow-hidden ${
                        isOpen ? "border-teal-500 bg-teal-50/30" : "border-stone-200 bg-stone-50/70"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSuggestedRecipe(idx)}
                        className="w-full p-3.5 text-left space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold text-teal-700 bg-teal-100/80 px-2 py-0.5 rounded-full">
                              提案 {idx + 1} {recipe.cook_time ? `・${recipe.cook_time}` : ""}
                            </span>
                            <h4 className="text-sm font-bold text-stone-900 mt-1">{recipe.title}</h4>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-stone-500 shrink-0 mt-1" />
                          )}
                        </div>

                        {Array.isArray(recipe.used_ingredients) && recipe.used_ingredients.length > 0 && (
                          <p className="text-[11px] text-stone-600">
                            <span className="font-semibold">使う食材：</span>
                            {recipe.used_ingredients.join("・")}
                          </p>
                        )}

                        {recipe.nutrition_point && (
                          <p className="text-xs text-teal-950 bg-white/80 rounded-lg px-2.5 py-1.5 border border-teal-100">
                            {recipe.nutrition_point}
                          </p>
                        )}

                        {(est.energy_kcal !== undefined || est.salt_g !== undefined) && (
                          <div className="flex flex-wrap gap-2 text-[10px] text-stone-600 pt-0.5">
                            {est.energy_kcal !== undefined && <span>目安 {est.energy_kcal}kcal</span>}
                            {est.protein_g !== undefined && <span>たんぱく質 {est.protein_g}g</span>}
                            {est.salt_g !== undefined && <span>塩分 {est.salt_g}g</span>}
                            {est.water_ml !== undefined && category === "透析患者" && (
                              <span className="text-sky-700 font-semibold">水分約 {est.water_ml}mL</span>
                            )}
                          </div>
                        )}
                      </button>

                      {isOpen && (
                        <div className="px-3.5 pb-3.5 pt-2 border-t border-teal-200/70 bg-white space-y-3 text-xs">
                          {recipeDetailLoading && !detailData ? (
                            <p className="text-teal-700 font-semibold py-2">
                              管理栄養士が作り方をまとめています...
                            </p>
                          ) : detailData ? (
                            <>
                              {Array.isArray(detailData.ingredients_list) && detailData.ingredients_list.length > 0 && (
                                <div className="space-y-1">
                                  <p className="font-bold text-stone-800">【材料（1人分目安）】</p>
                                  <ul className="list-disc list-inside text-stone-700 space-y-0.5">
                                    {detailData.ingredients_list.map((ing, i) => (
                                      <li key={i}>{ing}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {Array.isArray(detailData.steps) && detailData.steps.length > 0 && (
                                <div className="space-y-1">
                                  <p className="font-bold text-stone-800">【作り方】</p>
                                  <ol className="list-decimal list-inside text-stone-700 space-y-1 leading-relaxed">
                                    {detailData.steps.map((step, i) => (
                                      <li key={i}>{step}</li>
                                    ))}
                                  </ol>
                                </div>
                              )}

                              {detailData.dietitian_tips && (
                                <div className="bg-amber-50/80 border border-amber-200/80 rounded-xl p-2.5 text-amber-950 leading-relaxed">
                                  <span className="font-bold">管理栄養士の調理ポイント：</span>
                                  {detailData.dietitian_tips}
                                </div>
                              )}
                            </>
                          ) : null}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-stone-800 mb-1.5">{month}月の旬のおすすめ食材</h2>
            <div className="flex flex-wrap gap-1.5">
              {(SEASONAL_FOODS[month] || []).map((food) => (
                <span key={food} className="text-xs bg-lime-50 text-lime-900 border border-lime-200 px-2.5 py-1 rounded-full">
                  {food}
                </span>
              ))}
            </div>
            {(category === "透析患者" || category === "保存期CKD") && (
              <p className="text-[11px] text-stone-500 mt-1.5">
                ※カリウム・リン・水分・鉄・亜鉛の必要量は病態や検査値によって変わります。主治医・管理栄養士の指示を優先してください。
              </p>
            )}
          </div>

          <div className="border-t border-stone-100 pt-3">
            <h2 className="text-sm font-bold text-stone-800 flex items-center gap-1.5 mb-1">
              <Activity className="w-4 h-4 text-teal-600" />
              ゆっくり運動（1〜2分）
            </h2>
            <p className="text-xs text-stone-700 leading-relaxed">{exerciseOfDay}</p>
          </div>

          <div className="border-t border-stone-100 pt-2.5 flex items-center gap-1.5 text-[11px] text-stone-500">
            <HeartHandshake className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span>体調に無理のない範囲で行い、医療・食事制限は主治医の指示を優先してください。</span>
          </div>
        </section>
      </main>
    </div>
  );
}