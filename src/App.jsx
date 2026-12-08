import React, { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Image as ImageIcon, Sparkles, Calendar, Activity, HeartHandshake } from "lucide-react";

const STORAGE_KEY = "dietitian_family_app_v1";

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

// 日本人の食事摂取基準：推定エネルギー必要量（kcal/日）
// [性別][年齢区分] = [活動レベルI（低い）, II（ふつう）, III（高い）]
// ※75歳以上は活動レベルIIIの設定がないため、IIの値を用いる
const EER_TABLE = {
  male: {
    "18-29": [2300, 2650, 3050],
    "30-49": [2300, 2700, 3050],
    "50-64": [2200, 2600, 2950],
    "65-74": [2050, 2400, 2750],
    "75+": [1800, 2100, 2100],
  },
  female: {
    "18-29": [1700, 2000, 2300],
    "30-49": [1750, 2050, 2350],
    "50-64": [1650, 1950, 2250],
    "65-74": [1550, 1850, 2100],
    "75+": [1400, 1650, 1650],
  },
};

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
        resolve({
          previewUrl: dataUrl,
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

// Googleカレンダーの予定作成URLを作る（分析結果＋目標目安を食事記録として保存）
const buildGoogleCalendarUrl = (result, targetContext = null) => {
  const formatCalendarDate = (date) => {
    return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  };

  const now = new Date();
  const end = new Date(now.getTime() + 30 * 60 * 1000);

  const dishes = Array.isArray(result.dishes) ? result.dishes : [];
  const dishNames = dishes.map((d) => d.name).filter(Boolean);
  const mealTitle =
    dishNames.length > 0
      ? `食事：${dishNames.join("、").slice(0, 40)}`
      : "食事記録";

  const detailLines = [];
  detailLines.push("【食事内容・栄養成分（合計）】");
  const t = result.total_nutrition || {};
  if (t.energy_kcal !== undefined) detailLines.push(`・エネルギー：${t.energy_kcal} kcal`);
  if (t.protein_g !== undefined) detailLines.push(`・たんぱく質：${t.protein_g} g`);
  if (t.salt_g !== undefined) detailLines.push(`・食塩相当量：${t.salt_g} g`);
  if (t.potassium_mg !== undefined) detailLines.push(`・カリウム：${t.potassium_mg} mg`);
  if (t.phosphorus_mg !== undefined) detailLines.push(`・リン：${t.phosphorus_mg} mg`);

  if (dishes.length > 0) {
    detailLines.push("");
    detailLines.push("【料理ごと】");
    dishes.forEach((d) => {
      detailLines.push(
        `・${d.name}（${d.estimated_amount_g}g）：${d.nutrition?.energy_kcal}kcal / 塩分${d.nutrition?.salt_g}g`
      );
    });
  }

  if (targetContext) {
    detailLines.push("");
    detailLines.push("【体格・目標カロリー目安】");
    detailLines.push(
      `・区分：${targetContext.category} ／ 性別：${targetContext.genderLabel}`
    );
    detailLines.push(
      `・標準体重（BMI22）：${targetContext.standardWeight} kg ／ 基準体重：${targetContext.activeWeight} kg`
    );
    if (targetContext.dailyTargetKcalMin !== null && targetContext.dailyTargetKcalMin !== undefined) {
      detailLines.push(
        `・1日の目標カロリー目安：約 ${targetContext.dailyTargetKcalMin}〜${targetContext.dailyTargetKcalMax} kcal（1食あたり約 ${targetContext.mealTargetKcalMin}〜${targetContext.mealTargetKcalMax} kcal）`
      );
      detailLines.push(
        `・活動レベル「${targetContext.activityLabel}」での目安：1日約 ${targetContext.dailyTargetKcalPoint} kcal（1食あたり約 ${targetContext.mealTargetKcalPoint} kcal）`
      );
      if (t.energy_kcal !== undefined) {
        const e = Number(t.energy_kcal);
        let compareText;
        if (e > targetContext.mealTargetKcalMax) {
          compareText = `1食目安の上限より +${Math.round(e - targetContext.mealTargetKcalMax)} kcal`;
        } else if (e < targetContext.mealTargetKcalMin) {
          compareText = `1食目安の下限より ${Math.round(e - targetContext.mealTargetKcalMin)} kcal`;
        } else {
          compareText = "1食目安の範囲内";
        }
        detailLines.push(`・今回の目安比較：${compareText}`);
      }
    }
    if (
      (targetContext.dailyTargetKcalMin === null ||
        targetContext.dailyTargetKcalMin === undefined) &&
      targetContext.dailyTargetKcalPoint
    ) {
      detailLines.push(
        `・1日の目標カロリー目安：約 ${targetContext.dailyTargetKcalPoint} kcal（推定エネルギー必要量・活動レベル「${targetContext.activityLabel}」／1食あたり約 ${targetContext.mealTargetKcalPoint} kcal）`
      );
      if (t.energy_kcal !== undefined) {
        const diffKcal = Math.round(Number(t.energy_kcal) - targetContext.mealTargetKcalPoint);
        const diffText =
          diffKcal > 0
            ? `1食目安より +${diffKcal} kcal`
            : diffKcal < 0
              ? `1食目安より ${diffKcal} kcal`
              : "1食目安通り";
        detailLines.push(`・今回の目安比較：${diffText}`);
      }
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

export default function App() {
  const cameraInputRef = useRef(null);
  const albumInputRef = useRef(null);

  const [category, setCategory] = useState("一般");
  const [gender, setGender] = useState("male"); // "male" | "female" | "unspecified"
  const [activity, setActivity] = useState("normal"); // "low" | "normal" | "high"
  const [ageBand, setAgeBand] = useState("30-49"); // 一般の推定エネルギー必要量用
  const [detail, setDetail] = useState("");
  const [heightCm, setHeightCm] = useState("165");
  const [weightKg, setWeightKg] = useState("");
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [notes, setNotes] = useState("");

  const [imageData, setImageData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState(null);
  const [clarificationAnswer, setClarificationAnswer] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.category) setCategory(saved.category);
      if (saved.gender) setGender(saved.gender);
      if (saved.activity) setActivity(saved.activity);
      if (saved.ageBand) setAgeBand(saved.ageBand);
      if (saved.detail) setDetail(saved.detail);
      if (saved.heightCm) setHeightCm(saved.heightCm);
      if (saved.weightKg) setWeightKg(saved.weightKg);
      if (saved.month) setMonth(saved.month);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ category, gender, activity, ageBand, detail, heightCm, weightKg, month })
      );
    } catch {
      // ignore storage errors
    }
  }, [category, gender, activity, ageBand, detail, heightCm, weightKg, month]);

  const genderLabel = useMemo(() => {
    if (gender === "male") return "男性";
    if (gender === "female") return "女性";
    return "指定なし";
  }, [gender]);

  const activityLabel = useMemo(() => {
    if (activity === "low") return "低い";
    if (activity === "high") return "高い";
    return "ふつう";
  }, [activity]);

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
      if (num < 18.5) bmiLabel = "低体重（やせ）";
      else if (num < 25) bmiLabel = "普通体重";
      else bmiLabel = "肥満";
    }

    // 1日の目標カロリー目安（kcal）：各基準の係数範囲で算出（性別では分けない）
    // 透析患者：30〜35 kcal/kg標準体重（日本透析医学会「慢性透析患者の食事療法基準」2014）
    // 保存期CKD：25〜35 kcal/kg標準体重（日本腎臓学会「慢性腎臓病に対する食事療法基準」2026）
    // 一般：係数方式の基準がないため、数値目標は出さない
    let kcalPerKgRange = null;
    if (category === "透析患者") {
      kcalPerKgRange = [30, 35];
    } else if (category === "保存期CKD") {
      kcalPerKgRange = [25, 35];
    }

    const dailyTargetKcalMin = kcalPerKgRange ? Math.round(activeWeight * kcalPerKgRange[0]) : null;
    const dailyTargetKcalMax = kcalPerKgRange ? Math.round(activeWeight * kcalPerKgRange[1]) : null;
    const mealTargetKcalMin = kcalPerKgRange ? Math.round(dailyTargetKcalMin / 3) : null;
    const mealTargetKcalMax = kcalPerKgRange ? Math.round(dailyTargetKcalMax / 3) : null;

    // 活動レベルに応じた目安（点）：透析・保存期は基準の範囲の中で活動量により選ぶ
    // 透析：低い30／ふつう32.5／高い35、保存期：低い25／ふつう30／高い35（kcal/kg標準体重）
    // 一般：推定エネルギー必要量（性別×年齢×活動レベル）を使用（性別「指定なし」では出さない）
    let dailyTargetKcalPoint = null;
    if (category === "透析患者") {
      const perKg = activity === "low" ? 30 : activity === "high" ? 35 : 32.5;
      dailyTargetKcalPoint = Math.round(activeWeight * perKg);
    } else if (category === "保存期CKD") {
      const perKg = activity === "low" ? 25 : activity === "high" ? 35 : 30;
      dailyTargetKcalPoint = Math.round(activeWeight * perKg);
    } else if (gender === "male" || gender === "female") {
      const idx = activity === "low" ? 0 : activity === "high" ? 2 : 1;
      dailyTargetKcalPoint = EER_TABLE[gender][ageBand][idx];
    }
    const mealTargetKcalPoint = dailyTargetKcalPoint ? Math.round(dailyTargetKcalPoint / 3) : null;

    return {
      standardWeight,
      activeWeight,
      isDefaultWeight: !(!Number.isNaN(w) && w > 20),
      bmi,
      bmiLabel,
      dailyTargetKcalMin,
      dailyTargetKcalMax,
      mealTargetKcalMin,
      mealTargetKcalMax,
      dailyTargetKcalPoint,
      mealTargetKcalPoint,
    };
  }, [heightCm, weightKg, category, gender, activity, ageBand]);

  const mealTargetSummary = useMemo(() => {
    const w = bodyMetrics.activeWeight;
    if (category === "透析患者") {
      return `1日目安 約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal（活動レベル${activityLabel}では約${bodyMetrics.dailyTargetKcalPoint}kcal）／ 1食目安 約${bodyMetrics.mealTargetKcalPoint}kcal / たんぱく質 ${((w * 0.9) / 3).toFixed(1)}〜${((w * 1.2) / 3).toFixed(1)}g / 食塩 2.0g未満`;
    }
    if (category === "保存期CKD") {
      return `1日目安 約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal（活動レベル${activityLabel}では約${bodyMetrics.dailyTargetKcalPoint}kcal）／ 1食目安 約${bodyMetrics.mealTargetKcalPoint}kcal / 食塩 2.0g未満`;
    }
    if (bodyMetrics.dailyTargetKcalPoint) {
      return `1日目安 約${bodyMetrics.dailyTargetKcalPoint}kcal（推定エネルギー必要量・活動レベル${activityLabel}）／ 1食目安 約${bodyMetrics.mealTargetKcalPoint}kcal（主食・主菜・副菜バランス）／ 食塩 約2.0〜2.5g以下`;
    }
    return `1食目安：主食・主菜・副菜のバランス（野菜120g目安）／食塩 約2.0〜2.5 g以下`;
  }, [category, bodyMetrics, activityLabel]);

  const targetContext = useMemo(
    () => ({
      category,
      gender,
      genderLabel,
      standardWeight: bodyMetrics.standardWeight,
      activeWeight: bodyMetrics.activeWeight,
      dailyTargetKcalMin: bodyMetrics.dailyTargetKcalMin,
      dailyTargetKcalMax: bodyMetrics.dailyTargetKcalMax,
      mealTargetKcalMin: bodyMetrics.mealTargetKcalMin,
      mealTargetKcalMax: bodyMetrics.mealTargetKcalMax,
      dailyTargetKcalPoint: bodyMetrics.dailyTargetKcalPoint,
      mealTargetKcalPoint: bodyMetrics.mealTargetKcalPoint,
      activityLabel,
    }),
    [category, gender, genderLabel, activityLabel, bodyMetrics]
  );

  // 分析結果のエネルギーと、活動レベルに応じた1食目安を比較したコメント生成
  const calorieGuidanceComment = useMemo(() => {
    const mealEnergy = Number(result?.total_nutrition?.energy_kcal);
    if (!result || Number.isNaN(mealEnergy) || mealEnergy <= 0) return "";
    if (bodyMetrics.mealTargetKcalPoint === null) return "";

    const point = bodyMetrics.mealTargetKcalPoint;
    let baseInfo;
    if (bodyMetrics.mealTargetKcalMin !== null) {
      baseInfo = `標準体重${bodyMetrics.standardWeight}kg基準の1日目標は約${bodyMetrics.dailyTargetKcalMin}〜${bodyMetrics.dailyTargetKcalMax}kcal、活動レベル「${activityLabel}」での1食目安は約${point}kcalです。`;
    } else {
      baseInfo = `推定エネルギー必要量（${genderLabel}・${ageBand}歳・活動レベル「${activityLabel}」）の1日目安は約${bodyMetrics.dailyTargetKcalPoint}kcal、1食あたり約${point}kcalです。`;
    }

    const diff = Math.round(mealEnergy - point);
    if (Math.abs(diff) <= 100) {
      return `${baseInfo} 今回の食事（${mealEnergy}kcal）は1食の目安にほぼ収まっています。ほかの食事でもこのペースを意識すると続けやすいです。`;
    }
    if (diff > 100) {
      return `${baseInfo} 今回の食事（${mealEnergy}kcal）は1食目安より約${diff}kcal多めです。次の食事や間食で主食・油・甘いものを控えめに調整してみてください。`;
    }
    return `${baseInfo} 今回の食事（${mealEnergy}kcal）は1食目安より約${Math.abs(diff)}kcal控えめです。エネルギー不足にならないよう、必要な栄養や次の食事の量もあわせて確認しましょう。`;
  }, [result, bodyMetrics, activityLabel, genderLabel, ageBand]);

  const handleFileChange = async (e, overrideNotes = null) => {
    const file = e?.target?.files?.[0];
    if (!file && !imageData) return;

    setErrorMsg("");
    try {
      let currentImg = imageData;
      if (file) {
        currentImg = await compressImageToBase64(file);
        setImageData(currentImg);
      }

      setLoading(true);
      const combinedNotes = overrideNotes !== null ? `${notes} / 補足回答: ${overrideNotes}` : notes;

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: currentImg.base64,
          mimeType: currentImg.mimeType,
          category,
          gender: genderLabel,
          activity: activityLabel,
          ageBand,
          detail,
          heightCm,
          weightKg: bodyMetrics.activeWeight,
          standardWeightKg: bodyMetrics.standardWeight,
          dailyTargetKcalMin: bodyMetrics.dailyTargetKcalMin,
          dailyTargetKcalMax: bodyMetrics.dailyTargetKcalMax,
          mealTargetKcalMin: bodyMetrics.mealTargetKcalMin,
          mealTargetKcalMax: bodyMetrics.mealTargetKcalMax,
          dailyTargetKcalPoint: bodyMetrics.dailyTargetKcalPoint,
          mealTargetKcalPoint: bodyMetrics.mealTargetKcalPoint,
          month,
          notes: combinedNotes,
          targetPerMeal: mealTargetSummary,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "解析に失敗しました");
      setResult(json);
    } catch (err) {
      setErrorMsg(err.message || "通信エラーが発生しました");
    } finally {
      setLoading(false);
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
        {/* 区分・体格設定 */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-3">
          <h2 className="text-sm font-bold text-stone-700">ご利用者の設定</h2>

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
            {category === "一般" && (
              <div>
                <label className="block text-stone-500 mb-1">年齢</label>
                <select
                  value={ageBand}
                  onChange={(e) => setAgeBand(e.target.value)}
                  className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5"
                >
                  <option value="18-29">18〜29歳</option>
                  <option value="30-49">30〜49歳</option>
                  <option value="50-64">50〜64歳</option>
                  <option value="65-74">65〜74歳</option>
                  <option value="75+">75歳以上</option>
                </select>
              </div>
            )}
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
              ステージ・運動習慣・補足（例：CKD G3b、筋トレ週3、ご飯半分、外食）
            </label>
            <input
              type="text"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="指定なし"
              className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-stone-500 mb-1">食事の補足（残した量・アレルギーなど）</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例：汁物は半分残しました"
              className="w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm"
            />
          </div>

          <p className="text-[11px] bg-teal-50 text-teal-900 rounded-xl px-3 py-2">
            {genderLabel}・基準体重 {bodyMetrics.activeWeight}kg{bodyMetrics.isDefaultWeight ? "（標準体重目安）" : ""}で算出：{mealTargetSummary}
          </p>
        </section>

        {/* カメラ撮影・写真選択 */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-3">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFileChange(e)}
          />
          <input
            ref={albumInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileChange(e)}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl text-sm shadow-sm"
            >
              <Camera className="w-4 h-4" />
              カメラで撮る
            </button>
            <button
              type="button"
              onClick={() => albumInputRef.current?.click()}
              className="flex items-center justify-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold py-3 rounded-xl text-sm"
            >
              <ImageIcon className="w-4 h-4" />
              アルバムから選ぶ
            </button>
          </div>

          {imageData && (
            <div className="space-y-2">
              <img
                src={imageData.previewUrl}
                alt="食事の写真"
                className="w-full max-h-64 object-cover rounded-xl border border-stone-200"
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => handleFileChange({ target: { files: [] } })}
                className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-sm"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? "管理栄養士が分析中..." : "この写真で栄養相談する"}
              </button>
            </div>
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
              onClick={() => handleFileChange({ target: { files: [] } }, clarificationAnswer)}
              className="bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              この内容で再解析する
            </button>
          </section>
        )}

        {result && result.status === "success" && (
          <section className="bg-white rounded-2xl p-4 shadow-sm border border-stone-200/70 space-y-4">
            <p className="text-[11px] text-stone-500">
              {result.meta?.disclaimer || "写真からの推定目安です。主治医・担当管理栄養士の指示を優先してください。"}
            </p>

            <div className="bg-teal-50/70 rounded-xl p-3 space-y-2">
              <h2 className="text-sm font-bold text-teal-900">今回の食事の総合評価</h2>
              <p className="text-sm text-stone-800 leading-relaxed">{result.evaluation?.overall_summary}</p>
              {calorieGuidanceComment && (
                <p className="text-xs text-teal-950 bg-white/80 rounded-lg p-2.5 leading-relaxed border border-teal-100">
                  <span className="font-bold">目標カロリー目安コメント：</span>
                  {calorieGuidanceComment}
                </p>
              )}
            </div>

            {result.total_nutrition && (
              <div className="grid grid-cols-5 gap-1.5 text-center text-xs">
                <div className="bg-stone-50 rounded-xl p-2">
                  <div className="text-[10px] text-stone-500">エネルギー</div>
                  <div className="font-bold">{result.total_nutrition.energy_kcal}</div>
                  <div className="text-[10px]">kcal</div>
                </div>
                <div className="bg-stone-50 rounded-xl p-2">
                  <div className="text-[10px] text-stone-500">たんぱく質</div>
                  <div className="font-bold">{result.total_nutrition.protein_g}</div>
                  <div className="text-[10px]">g</div>
                </div>
                <div className="bg-stone-50 rounded-xl p-2">
                  <div className="text-[10px] text-stone-500">食塩</div>
                  <div className="font-bold">{result.total_nutrition.salt_g}</div>
                  <div className="text-[10px]">g</div>
                </div>
                <div className="bg-stone-50 rounded-xl p-2">
                  <div className="text-[10px] text-stone-500">カリウム</div>
                  <div className="font-bold">{result.total_nutrition.potassium_mg}</div>
                  <div className="text-[10px]">mg</div>
                </div>
                <div className="bg-stone-50 rounded-xl p-2">
                  <div className="text-[10px] text-stone-500">リン</div>
                  <div className="font-bold">{result.total_nutrition.phosphorus_mg}</div>
                  <div className="text-[10px]">mg</div>
                </div>
              </div>
            )}

            {Array.isArray(result.dishes) && result.dishes.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold text-stone-600">料理ごとの目安</h3>
                {result.dishes.map((d, i) => (
                  <div key={i} className="flex justify-between items-center text-xs bg-stone-50 rounded-xl px-3 py-2">
                    <div>
                      <span className="font-bold text-stone-800">{d.name}</span>
                      <span className="text-stone-500 ml-2">({d.estimated_amount_g}g)</span>
                    </div>
                    <div className="text-stone-600">
                      {d.nutrition?.energy_kcal}kcal / 塩分{d.nutrition?.salt_g}g
                    </div>
                  </div>
                ))}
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

        {/* 旬のおすすめ食材＆ゆっくり運動 */}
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
                ※カリウムが気になる旬の野菜・芋類は、茹でこぼしや水にさらす工夫を取り入れて調整してください。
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