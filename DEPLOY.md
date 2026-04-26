# 🎧 Dashka v3.1 — Ear Mode

> **Real-time translation в AirPods** — отдельный экран внутри Dashka Chat.

```
Dashka Chat /        ← главная (frozen v3.0-stable, не трогаем)
Dashka Chat /ear     ← НОВЫЙ экран Ear Mode
```

## 🎯 Что это

```
🎤 Микрофон (или AirPods mic)
     ↓
🧠 STT (Whisper)
     ↓
🌐 Translate (GPT-4o-mini)
     ↓
🔊 TTS (Grok Eve/Leo) ← опционально
     ↓
👂 AirPods (только тебе)
```

**Speaker → ваше ухо за 3-4 секунды.** Окружающие не знают что вы слушаете перевод.

## 📋 Файлы (5)

```
🟢 lib/earRecorder.ts                    — chunk recorder (cycle pattern)
🟢 lib/audioQueue.ts                     — FIFO playback to AirPods
🟢 lib/earPipeline.ts                    — STT → Translate → TTS
🟢 features/earMode/EarMode.tsx          — single screen UI
🟢 app/ear/page.tsx                      — Next.js route /ear

📝 globals-ear-append.css                — append к app/globals.css
```

## 🚀 Команды deploy

```bash
cd ~/Documents/ITproject/Dashka-chat-sufler/Dashka-chat-sufler-api

unzip -o ~/Downloads/dashka-ear-mode.zip -d /tmp/

# 1. Скопировать новые файлы
mkdir -p lib features/earMode app/ear

cp /tmp/dashka-ear-mode/files/lib/earRecorder.ts        lib/earRecorder.ts
cp /tmp/dashka-ear-mode/files/lib/audioQueue.ts          lib/audioQueue.ts
cp /tmp/dashka-ear-mode/files/lib/earPipeline.ts         lib/earPipeline.ts
cp /tmp/dashka-ear-mode/files/features/earMode/EarMode.tsx features/earMode/EarMode.tsx
cp /tmp/dashka-ear-mode/files/app/ear/page.tsx           app/ear/page.tsx

# 2. Append CSS к globals.css
cat /tmp/dashka-ear-mode/files/app/globals-ear-append.css >> app/globals.css

# 3. Verify
ls app/ear/
ls features/earMode/
ls lib/

# 4. Build check
npx tsc --noEmit && echo "TS OK"
pnpm run build 2>&1 | tail -5

# 5. Deploy
git add lib/earRecorder.ts lib/audioQueue.ts lib/earPipeline.ts \
        features/earMode/EarMode.tsx app/ear/page.tsx app/globals.css
git commit -m "feat: v3.1 — Ear Mode (real-time translation in your ear)"
git push
vercel --prod

# 6. Open
open "https://dashka-chat-sufler.vercel.app/ear"
```

## 🧪 После deploy

### Главная (Dashka Chat) — НЕ ИЗМЕНИЛАСЬ:
```
https://dashka-chat-sufler.vercel.app
↓
Dual translator работает как был
```

### Ear Mode — НОВЫЙ:
```
https://dashka-chat-sufler.vercel.app/ear
↓
🎧 Ear Mode
Direction: EN → RU ▼
Voice: 🔊 ON / 🔇 OFF
[▶ START]
```

## 🎯 Тестовый сценарий (Sabina simulation)

```
1. Подключи AirPods (Pro с микрофоном — лучше)
2. Открой /ear
3. Direction: DE → RU (для Sabina)
4. Voice: 🔊 ON
5. Click [▶ START]
6. Микрофон permission → Allow
7. Кто-то говорит по-немецки
8. Через ~3 sec слышишь русский ТОЛЬКО ты в AirPods
9. Click [⏸ STOP] когда закончил
```

## 🎨 UX details

```
✅ Direction selector (3 направления)
✅ Voice ON/OFF (можно отключить TTS — только text в Recent)
✅ Pulse LIVE indicator
✅ Latency display
✅ Recent log (последние 3 пары)
✅ Back link → /
✅ Никакого chat UI, никаких textarea
✅ Минималистичный single screen
```

## 🎓 Solar Team architectural decision

```
═══════════════════════════════════════════════════════════════
  Один проект, два режима:
  
  /         Dashka Chat   = инструмент для типы и говори
                            (push-to-talk + share)
  
  /ear      Ear Mode      = слушай и говори
                            (continuous + AirPods)
  
  Они НЕ смешиваются. У каждого свой UX.
═══════════════════════════════════════════════════════════════
```

## ⚪ Что НЕ меняется

- ✅ app/page.tsx (главная Dashka Chat) — не трогаем
- ✅ Pane.tsx, usePane.ts, useFlow.ts — не трогаем
- ✅ cleanEngine.ts — не трогаем
- ✅ API routes (stt, translate, tts) — переиспользуем как есть
- ✅ Streaming section на главной — остаётся

**5 новых файлов + 1 append к CSS. Pure addition.**
