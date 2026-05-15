const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { auth, requireUser } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// @route   POST /api/ai/analyze-food
// @desc    Analyze food from image
// @access  Private
router.post('/analyze-food', auth, requireUser, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    // In a real implementation, this would call an AI service
    // For now, we'll return mock data
    const mockAnalysis = {
      detectedFoods: [
        {
          name: 'Grilled Chicken Breast',
          confidence: 0.95,
          nutrition: {
            calories: 231,
            protein: 43.5,
            carbohydrates: 0,
            fat: 5.0,
            fiber: 0,
            sugar: 0,
            sodium: 74
          },
          serving: {
            size: 100,
            unit: 'grams'
          }
        },
        {
          name: 'Steamed Broccoli',
          confidence: 0.88,
          nutrition: {
            calories: 34,
            protein: 2.8,
            carbohydrates: 6.6,
            fat: 0.4,
            fiber: 2.6,
            sugar: 1.5,
            sodium: 33
          },
          serving: {
            size: 100,
            unit: 'grams'
          }
        }
      ],
      totalNutrition: {
        calories: 265,
        protein: 46.3,
        carbohydrates: 6.6,
        fat: 5.4,
        fiber: 2.6,
        sugar: 1.5,
        sodium: 107
      },
      suggestions: [
        'Consider adding a complex carbohydrate like brown rice for balanced nutrition',
        'Great protein choice! Chicken breast is lean and nutritious'
      ]
    };

    res.json({
      message: 'Food analysis completed',
      analysis: mockAnalysis
    });
  } catch (error) {
    console.error('Food analysis error:', error);
    res.status(500).json({ message: 'Server error during food analysis' });
  }
});

// @route   POST /api/ai/analyze-mood-correlation
// @desc    Analyze mood and food correlations
// @access  Private
router.post('/analyze-mood-correlation', auth, requireUser, async (req, res) => {
  try {
    const { days = 30 } = req.body;

    // In a real implementation, this would analyze actual user data
    // For now, we'll return mock correlation analysis
    const mockCorrelations = {
      correlations: [
        {
          factor1: 'protein_intake',
          factor2: 'mood_score',
          correlation: 0.65,
          significance: 0.02,
          insight: 'Higher protein intake is associated with better mood scores',
          recommendation: 'Consider increasing protein intake, especially in the morning'
        },
        {
          factor1: 'sugar_intake',
          factor2: 'mood_score',
          correlation: -0.45,
          significance: 0.05,
          insight: 'High sugar intake may lead to mood crashes later in the day',
          recommendation: 'Reduce refined sugar intake and opt for complex carbohydrates'
        },
        {
          factor1: 'sleep_duration',
          factor2: 'mood_score',
          correlation: 0.72,
          significance: 0.01,
          insight: 'Adequate sleep is strongly correlated with better mood',
          recommendation: 'Aim for 7-9 hours of sleep per night for optimal mood'
        }
      ],
      insights: [
        {
          type: 'positive',
          category: 'nutrition',
          title: 'Protein-Mood Connection',
          description: 'Your mood tends to be better on days when you consume adequate protein.',
          data: { correlation: 0.65, days_analyzed: days }
        },
        {
          type: 'recommendation',
          category: 'sleep',
          title: 'Sleep Optimization',
          description: 'Improving your sleep duration could significantly boost your mood.',
          data: { correlation: 0.72, current_avg: 6.5, recommended: 8 }
        }
      ],
      recommendations: [
        {
          category: 'nutrition',
          title: 'Increase Morning Protein',
          description: 'Start your day with a protein-rich breakfast to support stable mood throughout the day.',
          actionItems: [
            'Include eggs, Greek yogurt, or protein smoothie in breakfast',
            'Aim for 20-30g protein in the morning'
          ],
          priority: 'high',
          timeframe: '1-week'
        },
        {
          category: 'sleep',
          title: 'Improve Sleep Hygiene',
          description: 'Better sleep quality will have a positive impact on your daily mood.',
          actionItems: [
            'Maintain consistent bedtime routine',
            'Avoid screens 1 hour before bed',
            'Keep bedroom cool and dark'
          ],
          priority: 'medium',
          timeframe: '2-weeks'
        }
      ]
    };

    res.json({
      message: 'Mood correlation analysis completed',
      analysis: mockCorrelations
    });
  } catch (error) {
    console.error('Mood correlation analysis error:', error);
    res.status(500).json({ message: 'Server error during correlation analysis' });
  }
});

// @route   POST /api/ai/generate-insights
// @desc    Generate personalized insights
// @access  Private
router.post('/generate-insights', auth, requireUser, async (req, res) => {
  try {
    const { category, timeframe = 'week' } = req.body;

    // Mock AI-generated insights
    const mockInsights = {
      nutrition: {
        insights: [
          {
            type: 'positive',
            title: 'Great Hydration Habits',
            description: 'You\'ve been consistently meeting your water intake goals this week!',
            impact: 'high',
            data: { days_met: 6, target: 8 }
          },
          {
            type: 'recommendation',
            title: 'Fiber Intake Optimization',
            description: 'Consider adding more fiber-rich foods to support digestive health.',
            impact: 'medium',
            data: { current_avg: 18, recommended: 25 }
          }
        ],
        recommendations: [
          'Add berries to your morning routine for natural fiber',
          'Include leafy greens in at least one meal daily'
        ]
      },
      mood: {
        insights: [
          {
            type: 'positive',
            title: 'Stable Mood Pattern',
            description: 'Your mood has been consistently positive this week.',
            impact: 'high',
            data: { avg_mood: 7.8, trend: 'stable' }
          }
        ],
        recommendations: [
          'Continue your current stress management practices',
          'Consider journaling to maintain emotional awareness'
        ]
      },
      activity: {
        insights: [
          {
            type: 'recommendation',
            title: 'Activity Consistency',
            description: 'Try to maintain more consistent daily activity levels.',
            impact: 'medium',
            data: { active_days: 4, target: 7 }
          }
        ],
        recommendations: [
          'Take a 10-minute walk during lunch breaks',
          'Set a daily step goal of 8,000 steps'
        ]
      }
    };

    const selectedInsights = category ? mockInsights[category] : mockInsights;

    res.json({
      message: 'Insights generated successfully',
      insights: selectedInsights,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Generate insights error:', error);
    res.status(500).json({ message: 'Server error during insight generation' });
  }
});

// @route   POST /api/ai/chat
// @desc    AI chat assistant
// @access  Private
router.post('/chat', auth, requireUser, [
  body('message').notEmpty().withMessage('Message is required'),
  body('context').optional().isObject().withMessage('Context must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message, context = {} } = req.body;

    // Pull metrics from context (sent by client)
    const safeNum = (v) => Number.isFinite(Number(v)) ? Number(v) : 0
    const today = {
      mood: safeNum(context?.today?.mood),
      sleep: safeNum(context?.today?.sleep),
      steps: safeNum(context?.today?.steps),
      calories: safeNum(context?.today?.calories)
    }
    const week = {
      mood: safeNum(context?.week?.mood),
      sleep: safeNum(context?.week?.sleep),
      steps: safeNum(context?.week?.steps),
      calories: safeNum(context?.week?.calories)
    }
    const month = {
      mood: safeNum(context?.month?.mood),
      sleep: safeNum(context?.month?.sleep),
      steps: safeNum(context?.month?.steps),
      calories: safeNum(context?.month?.calories)
    }

    const lower = String(message || '').toLowerCase()
    const period = lower.includes('today') ? 'today' : lower.includes('month') ? 'month' : 'week'
    const M = period === 'today' ? today : period === 'month' ? month : week

    const wantsMood = /(mood|stress|anx|depress|feel)/.test(lower)
    const wantsSleep = /(sleep|insomnia|rest)/.test(lower)
    const wantsActivity = /(steps|walk|run|exercise|activity|workout)/.test(lower)
    const wantsNutrition = /(diet|calorie|calories|food|meal|nutrition|eat)/.test(lower)
    const wantsSummary = !(wantsMood || wantsSleep || wantsActivity || wantsNutrition)

    const lines = []

    const fmt = (n, unit = '') => {
      if (!Number.isFinite(n)) return `0${unit}`
      return unit === 'kcal' ? `${Math.round(n)} ${unit}` : unit === 'h' ? `${n.toFixed(1)}${unit}` : `${Math.round(n).toLocaleString()}${unit}`
    }

    // Condition-specific exclusive responses
    const isFever = /(fever|temperature|pyrexia)/.test(lower)
    const isCold = /(\bcold\b|runny nose|congestion|sore throat|\bthroat\b|coryza)/.test(lower)
    const isHeadache = /(headache|migraine|head pain|forehead pain|temple pain)/.test(lower)

    if (isFever && !isCold && !isHeadache) {
      const feverOnly = []
      feverOnly.push('Fever care (general, not a diagnosis):')
      feverOnly.push('- Hydrate: water, oral rehydration solution, or clear soups; small frequent sips.')
      feverOnly.push('- Rest in a cool, well‑ventilated room. Light clothing, lukewarm sponge if uncomfortable.')
      feverOnly.push('- Nutrition: easy‑to‑digest foods (rice, dal, curd/yogurt, fruits like banana).')
      feverOnly.push('- Medication: If safe for you, consider acetaminophen/paracetamol as per label. Avoid combining multiple fever meds.')
      feverOnly.push('- Track temperature 2–3× daily and note associated symptoms (cough, sore throat, rash, body pain).')
      feverOnly.push('Seek urgent care if:')
      feverOnly.push('• Fever > 39°C (102.2°F), or persists > 3 days, or returns after improving.')
      feverOnly.push('• Severe headache with stiff neck, confusion, chest pain/shortness of breath, dehydration, persistent vomiting, seizure, or rash.')
      feverOnly.push('Note: This is wellness guidance, not medical advice. Please consult a clinician for diagnosis and treatment.')

      return res.json({
        message: 'AI response generated',
        response: {
          text: feverOnly.join('\n'),
          suggestions: ['Fever care checklist', 'When to see a doctor for fever'],
          timestamp: new Date().toISOString()
        }
      })
    }

    if (isCold && !isFever && !isHeadache) {
      const coldOnly = []
      coldOnly.push('Cold/Upper‑respiratory care (general, not a diagnosis):')
      coldOnly.push('- Rest and fluids: warm water, soups, and honey+lemon in warm water (avoid honey for <1 year age).')
      coldOnly.push('- Steam inhalation 1–2× daily for congestion if comfortable. Saline nasal drops/spray can help.')
      coldOnly.push('- Gargle with warm salt water for sore throat; lozenges for temporary relief.')
      coldOnly.push('- If safe for you, you may use acetaminophen/paracetamol for fever/body pain per label. Avoid overlapping cold/fever meds.')
      coldOnly.push('- Maintain hygiene: hand‑washing, mask if coughing/sneezing to protect others.')
      coldOnly.push('See a clinician sooner if:')
      coldOnly.push('• High fever > 39°C, shortness of breath/wheezing, chest pain, ear pain, severe sore throat with drooling, or symptoms > 7–10 days without improvement.')
      coldOnly.push('Note: This is wellness guidance, not medical advice. Please consult a clinician for diagnosis and treatment.')

      return res.json({
        message: 'AI response generated',
        response: {
          text: coldOnly.join('\n'),
          suggestions: ['Cold relief plan', 'Steam & saline routine'],
          timestamp: new Date().toISOString()
        }
      })
    }

    if (isHeadache && !isFever && !isCold) {
      const headacheOnly = []
      headacheOnly.push('Headache care (general, not a diagnosis):')
      headacheOnly.push('- Rest in a quiet, dark room. Limit screens; consider a short nap if possible.')
      headacheOnly.push('- Hydration first. If you skipped caffeine and usually take it, a small normal dose may help (avoid late evening).')
      headacheOnly.push('- Gentle neck/shoulder stretches and a cool or warm compress to tense areas can relieve tension.')
      headacheOnly.push('- Nutrition: regular small meals; avoid trigger foods (excess sugar, processed meats) if you notice patterns.')
      headacheOnly.push('- Medication: If safe for you, consider acetaminophen/paracetamol or ibuprofen as per label (avoid if ulcer/kidney issues unless doctor advises).')
      headacheOnly.push('- Track triggers: sleep loss, dehydration, stress, missed meals, bright light, strong odors.')
      headacheOnly.push('Seek urgent care if:')
      headacheOnly.push('• “Worst headache of life”, sudden/thunderclap onset, head injury, new neuro signs (weakness, slurred speech, vision loss).')
      headacheOnly.push('• Fever with stiff neck, persistent vomiting, confusion, or headache lasting >72 hours despite rest/OTC meds.')
      headacheOnly.push('Note: This is wellness guidance, not medical advice. Please consult a clinician for diagnosis and treatment.')

      return res.json({
        message: 'AI response generated',
        response: {
          text: headacheOnly.join('\n'),
          suggestions: ['Headache relief checklist', 'Neck stretch routine'],
          timestamp: new Date().toISOString()
        }
      })
    }

    if (wantsSummary || wantsMood) {
      lines.push(`Mood (${period}): ${M.mood.toFixed(1)}/10.`)
      if (M.mood >= 7) lines.push('Your mood is strong. Keep reinforcing sunlight exposure, brief social check‑ins, and consistent routines.')
      else if (M.mood >= 5) lines.push('Mood is ok. Try a 10–15 minute walk and 5 minutes of deep breathing to nudge it up.')
      else lines.push('Mood is low. Prioritize sleep hygiene, a short outdoor walk, and one gratitude note today.')
    }

    if (wantsSummary || wantsSleep) {
      lines.push(`Sleep (${period}): ${fmt(M.sleep, 'h')} avg.`)
      if (M.sleep >= 7.5) lines.push('Sleep looks healthy. Maintain fixed bed/wake times and a cool, dark room.')
      else if (M.sleep >= 6) lines.push('Sleep is moderate. Power down screens 60m before bed and consider a wind‑down routine.')
      else lines.push('Sleep is short. Try earlier wind‑down, avoid caffeine after noon, and keep naps <20m.')
    }

    if (wantsSummary || wantsActivity) {
      lines.push(`Activity (${period}): ~${fmt(M.steps)} steps/day.`)
      if (M.steps >= 8000) lines.push('Great activity level. Add 1–2 short mobility blocks to prevent stiffness.')
      else if (M.steps >= 4000) lines.push('Moderate activity. Add one 10–15 minute walk to reach the 8k zone.')
      else lines.push('Low activity. Start with a 5–10 minute walk after meals, aiming for 3 walks today.')
    }

    if (wantsSummary || wantsNutrition) {
      lines.push(`Calories (${period}): ~${fmt(M.calories, 'kcal')}/day.`)
      if (M.calories >= 2200) lines.push('Calories trend high. Balance plates: 1/2 vegetables, 1/4 protein, 1/4 carbs; drink water before meals.')
      else if (M.calories >= 1400) lines.push('Calories look reasonable. Include protein each meal and add fiber (veggies/fruit).')
      else lines.push('Calories seem low. Ensure regular meals/snacks with protein to support energy and mood.')
    }

    // Basic medical-advice (non-diagnostic) block
    const medKeywords = /(medical|advice|symptom|fever|temperature|pyrexia|cough|cold|sore throat|throat|runny nose|congestion|pain|ache|headache|bp|pressure|sugar|diabetes|hypertension|injury|wound|vomit|nausea)/
    if (medKeywords.test(lower)) {
      // Condition specific: Fever
      if (/(fever|temperature|pyrexia)/.test(lower)) {
        lines.push('\nFever care (general, not a diagnosis):')
        lines.push('- Hydrate: water, oral rehydration solution, or clear soups; small frequent sips.')
        lines.push('- Rest in a cool, well‑ventilated room. Light clothing, lukewarm sponge if uncomfortable.')
        lines.push('- Nutrition: easy‑to‑digest foods (rice, dal, curd/yogurt, fruits like banana).')
        lines.push('- Medication: If safe for you, consider acetaminophen/paracetamol as per label. Avoid combining multiple fever meds.')
        lines.push('- Track temperature 2–3× daily and note associated symptoms (cough, sore throat, rash, body pain).')
        lines.push('Seek urgent care if:')
        lines.push('• Fever > 39°C (102.2°F), or persists > 3 days, or returns after improving.')
        lines.push('• Severe headache with stiff neck, confusion, chest pain/shortness of breath, dehydration, persistent vomiting, seizure, or rash.')
      }

      // Condition specific: Common cold / upper respiratory symptoms
      if (/(\bcold\b|runny nose|congestion|sore throat|\bthroat\b|coryza)/.test(lower)) {
        lines.push('\nCold/Upper‑respiratory care (general, not a diagnosis):')
        lines.push('- Rest and fluids: warm water, soups, and honey+lemon in warm water (avoid honey for <1 year age).')
        lines.push('- Steam inhalation 1–2× daily for congestion if comfortable. Saline nasal drops/spray can help.')
        lines.push('- Gargle with warm salt water for sore throat; lozenges for temporary relief.')
        lines.push('- If safe for you, you may use acetaminophen/paracetamol for fever/body pain per label. Avoid overlapping cold/fever meds.')
        lines.push('- Maintain hygiene: hand‑washing, mask if coughing/sneezing to protect others.')
        lines.push('See a clinician sooner if:')
        lines.push('• High fever > 39°C, shortness of breath/wheezing, chest pain, ear pain, severe sore throat with drooling, or symptoms > 7–10 days without improvement.')
      }

      // Generic guidance
      lines.push('\nGeneral care (not a diagnosis):')
      lines.push('- Rest, hydrate well, and eat light, balanced meals.')
      lines.push('- Monitor symptoms; keep a simple log (temperature, pain level, triggers).')
      lines.push('- For pain/fever, consider over‑the‑counter options if safe for you; follow label instructions.')
      lines.push('- Avoid strenuous activity until symptoms improve.')
      lines.push('Red flags — seek urgent medical care if you have:')
      lines.push('• Chest pain, severe shortness of breath, confusion, fainting, sudden weakness, or worsening severe pain.')
      lines.push('• High persistent fever (>39°C), dehydration signs, blood in stool/vomit, or new severe headache with stiff neck.')
      lines.push('Please consult a licensed clinician for diagnosis and treatment tailored to you.')
    }

    const suggestions = []
    if (wantsSleep || wantsSummary) suggestions.push('Improve sleep this week', 'Bedtime routine tips')
    if (wantsActivity || wantsSummary) suggestions.push('Quick 10‑minute walk plan', 'Beginner home workout')
    if (wantsNutrition || wantsSummary) suggestions.push('Balanced plate guide', 'High‑protein breakfast ideas')
    if (wantsMood || wantsSummary) suggestions.push('5‑minute breathing exercise', 'Gratitude journaling prompt')

    const responseText = lines.join('\n') + '\n\nNote: Wellness guidance only; not medical advice.'

    res.json({
      message: 'AI response generated',
      response: {
        text: responseText,
        suggestions,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({ message: 'Server error during AI chat' });
  }
});

module.exports = router;
