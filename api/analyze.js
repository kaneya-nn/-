export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
  }

  try {
    const {
      imageBase64,
      mimeType = "image/jpeg",
      category,
      ckdStage,
      ageGroup,
      gender,
      detail,
      heightCm,
      weightKg,
      standardWeightKg,
      dailyTargetKcal,
      mealTargetKcal,
      month,
      notes,
      targetPerMeal,
      promptOverride,
      mode,
      labelImageBase64,
      labelMimeType,
      images,
    } = req.body || {};

    if (!imageBase64) {
      return res.status(400).json({ error: "Image is required" });
    }

    // 献立提案（fridge_suggest）・作り方表示（recipe_detail）では、アプリ側が用意したプロンプトを使う
    const promptText =
      promptOverride ||
      `
あなたは管理栄養士です。コンセプトは「一家族に一人、管理栄養士がいる」。
家族の食卓を見守る身近な専門家として、温かく、かつ科学的根拠に基づいた栄養相談を行ってください。

### 入力データ
- 利用者区分：${category || "一般"}
- CKDステージ：${ckdStage || "指定なし"}
- 年齢区分：${ageGroup || "指定なし"}
- 性別：${gender || "指定なし"}
- ステージ・詳細・補足：${detail || "指定なし"}
- 身長：${heightCm ? `${heightCm} cm` : "未入力"}
- 基準体重：${weightKg ? `${weightKg} kg` : "60 kg相当（未入力のため標準体重60kg相当として計算）"}
- 標準体重（BMI22目安）：${standardWeightKg ? `${standardWeightKg} kg` : "未算出"}
- カロリー目安：1日 約${dailyTargetKcal || "—"} kcal / 1食 約${mealTargetKcal || "—"} kcal
- 対象月：${month || 12}月
- 1食あたりの目標目安（参考）：${targetPerMeal || "未指定"}
- 利用者からの補足：${notes || "なし"}

### 解析と評価のステップ
1. 写真から料理が隠れている、極端に不鮮明、または明らかに複数人分の大皿料理で1人分の量が特定できない場合は status を "needs_clarification" にし、clarification_question に優しく確認する質問文を入れてください。解析可能な場合は status を "success" にしてください。
2. 文部科学省「日本食品標準成分表」を基準に、料理1品ごとの目安量（g）と、エネルギー（kcal）・たんぱく質（g）・食塩相当量（g）・カリウム（mg）・リン（mg）・鉄（mg）・亜鉛（mg）を推定してください。汁物・麺類は汁の摂取量も考慮してください。
3. 基準（1日量の約1/3を1食の目安として評価）：
   - 透析患者（透析食事療法基準）：エネルギー30〜35 kcal/kg/日、たんぱく質0.9〜1.2 g/kg/日、食塩6g/日未満、カリウム2,000mg/日以下、リン「たんぱく質(g)×15 mg/日」以下。
   - 保存期CKD（慢性腎臓病に対する食事療法基準 2026年版を踏まえた評価）：一律の厳しい制限よりも、低栄養・フレイル予防のためのエネルギー確保（25〜35 kcal/kg/日）と、病態・検査値・ステージ・年齢に応じた個別調整や定期見直しを重視してください。たんぱく質はG1〜G2では過剰摂取を避ける程度、G3aは0.8〜1.0、G3b〜G5は0.6〜0.8 g/kg/日を目安としつつ高齢者では低栄養予防を優先し、食塩は6g/日未満を目安に評価してください。
   - 一般（厚生労働省「日本人の食事摂取基準」）：主食・主菜・副菜のバランス、食塩（男性7.5g未満・女性6.5g未満/日）、野菜量（1日350g＝1食120g目安）。運動習慣があればスポーツ栄養学の推奨値も併用。
   - 鉄・亜鉛（全区分共通）：料理ごとの鉄（mg）・亜鉛（mg）を推定し、貧血・味覚・低栄養や採血値・服薬状況に応じた無理のない工夫に触れてください。
4. 原因となっている料理名を具体的に名指しし、加工食品の無機リン（吸収率の高さ）にも必要に応じて触れてください。改善提案は1〜2個に絞ってください。
5. 医療診断や治療指示は行わず、数値がオーバーしていても責めないでください。補足にアレルギーや禁止食材があれば最優先で配慮してください。

### 出力ルール
必ず以下のJSON形式のみを返してください。前後に説明文やコードブロック（\`\`\`）を付けないでください。
{
  "status": "success",
  "clarification_question": null,
  "meta": {
    "user_category": "区分",
    "assumed_weight_kg": 60,
    "is_default_weight": false,
    "reference_guidelines": ["出典名"],
    "disclaimer": "写真からの推定目安であり、主治医・担当管理栄養士の指示を優先してください。"
  },
  "dishes": [
    {
      "name": "料理名",
      "estimated_amount_g": 150,
      "amount_description": "茶碗軽く1杯分など",
      "nutrition": {
        "energy_kcal": 250,
        "protein_g": 4.0,
        "salt_g": 0.0,
        "potassium_mg": 45,
        "phosphorus_mg": 50,
        "iron_mg": 0.5,
        "zinc_mg": 0.6
      }
    }
  ],
  "total_nutrition": {
    "energy_kcal": 0,
    "protein_g": 0.0,
    "salt_g": 0.0,
    "potassium_mg": 0,
    "phosphorus_mg": 0,
    "iron_mg": 0.0,
    "zinc_mg": 0.0
  },
  "evaluation": {
    "overall_summary": "総合評価（2〜3文）",
    "good_points": [{ "title": "見出し", "detail": "具体的な良い点" }],
    "caution_points": [{ "nutrient": "salt", "target_dish": "料理名", "detail": "気をつける点" }],
    "actionable_tips": [{ "action": "工夫のタイトル", "expected_effect": "期待できる効果" }],
    "warm_closing_message": "温かい締めくくりの一言",
    "slow_exercise_tip": "高齢者でも安全にできるゆっくり運動（1〜2分）の提案"
  }
}
`;

    // 料理写真＋原材料ラベル写真の2枚に対応（重複は除いてGeminiへ送る）
    const imageParts = [];
    const seenImages = new Set();
    const pushImage = (data, type) => {
      if (data && !seenImages.has(data)) {
        seenImages.add(data);
        imageParts.push({
          inline_data: { mime_type: type || "image/jpeg", data },
        });
      }
    };
    if (Array.isArray(images)) {
      images.forEach((img) => pushImage(img?.base64, img?.mimeType));
    }
    pushImage(imageBase64, mimeType);
    pushImage(labelImageBase64, labelMimeType);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: promptText }, ...imageParts],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
          },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || "Gemini API error" });
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(cleaned);

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Unexpected server error" });
  }
}