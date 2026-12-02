import React, { useState } from "react";
import {
  TextField, Button, Typography, Paper, Box, CircularProgress,
  IconButton, Stack,
} from "@mui/material";
import { storage, db } from "./firebase.js";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { deleteStorageFile } from "./lib/storageFile";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import PhotoCamera from '@mui/icons-material/PhotoCamera';
import SendIcon from "@mui/icons-material/Send";
import CloseIcon from '@mui/icons-material/Close';

import { createRipple, createBuriPang, vibrate } from "./touchEffects";
import { recordCheckin } from "./CharacterPet";
import { DIARY_BONUS_CAP, diaryBonusFor, fetchTodayDiaryCount } from "./lib/diaryBonus";
import buri4 from "./assets/KakaoTalk_20260316_132913765.webp";

// ── 새 캐릭터 이미지 ──────────────────────────────────────────
import buriHappy   from "./assets/KakaoTalk_20260424_173752880.webp"; // 웃는 (행복)
import buriExcited from "./assets/KakaoTalk_20260424_173800871.webp"; // 꽃 들고 (신남)
import buriCry     from "./assets/KakaoTalk_20260424_173745257.webp"; // 울음
import buriCry2     from "./assets/KakaoTalk_20260424_173832207.webp"; // 슬픔
import buriAngry   from "./assets/KakaoTalk_20260424_173820661.webp"; // 불꽃 (화남)
import buriLove    from "./assets/KakaoTalk_20260424_173810950.webp"; // 하트눈 (설렘)
import buriTired   from "./assets/KakaoTalk_20260424_173840927.webp"; // 졸린 (피곤)
import buriLucky   from "./assets/KakaoTalk_20260424_173734582.webp"; // 네잎클로버 (최고)
import buriCouple  from "./assets/KakaoTalk_20260424_173657493.webp"; // 커플 (장식)
import { alpha, B } from "./lib/constants";

const emotions = [
  { label: "행복", emoji: "🥰", buriImg: buriHappy   },
  { label: "신남", emoji: "🥳", buriImg: buriExcited  },
  { label: "울음", emoji: "😭", buriImg: buriCry      },
  { label: "슬픔", emoji: "😢", buriImg: buriCry2      },
  { label: "화남", emoji: "👹", buriImg: buriAngry    },
  { label: "설렘", emoji: "🫶", buriImg: buriLove     },
  { label: "피곤", emoji: "🥱", buriImg: buriTired    },
  { label: "최고", emoji: "🔥", buriImg: buriLucky    },
];

const sendNotification = async (currentUser, diaryId) => {
  try {
    await addDoc(collection(db, "notifications"), {
      writer: currentUser, type: "diary",
      content: `${currentUser}가 새로운 기록을 남겼어요! 📝`,
      createdAt: serverTimestamp(), isRead: false,
    });
  } catch (e) { console.error("알림 전송 실패:", e); }
};

const compressImage = (file, maxWidth = 1200, quality = 0.82) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = ({ target: { result } }) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) { reject(new Error('이미지 압축 실패')); return; }
            resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
          },
          'image/jpeg', quality
        );
      };
      img.onerror = () => reject(new Error('이미지를 불러오지 못했어요'));
      img.src = result;
    };
    reader.onerror = () => reject(new Error('파일을 읽지 못했어요'));
    reader.readAsDataURL(file);
  });

const DiaryWrite = ({ currentUser }) => {
  const [content, setContent]   = useState("");
  const [file, setFile]         = useState(null);
  const [preview, setPreview]   = useState(null);
  const [loading, setLoading]   = useState(false);
  const [emotion, setEmotion]   = useState("행복");

  const selectedEm = emotions.find(e => e.label === emotion);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    try {
      const compressed = await compressImage(selectedFile);
      setFile(compressed);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(compressed);
    } catch (e) {
      console.error("사진 처리 실패:", e);
      alert("사진을 처리하지 못했어요. 다른 사진을 선택해 주세요.");
    }
  };

  const handleCancelFile = () => { setFile(null); setPreview(null); };

  const handleSave = async () => {
    if (!content.trim() && !file) { alert("내용을 입력하거나 사진을 선택해주세요."); return; }
    setLoading(true);
    try {
      let finalImageUrl = "", finalImagePath = "";
      if (file) {
        finalImagePath = `images/${Date.now()}_${file.name}`;
        const storageRef = ref(storage, finalImagePath);
        const snapshot = await uploadBytesResumable(storageRef, file);
        finalImageUrl = await getDownloadURL(snapshot.ref);
      }
      const selectedEmoji = selectedEm?.emoji ?? "📝";
      let docRef;
      try {
        docRef = await addDoc(collection(db, "diaries"), {
          content, imageUrl: finalImageUrl, imagePath: finalImagePath, emoji: selectedEmoji,
          author: currentUser || "지수", emotion,
          createdAt: serverTimestamp(), likes: [],
        });
      } catch (err) {
        if (finalImagePath) await deleteStorageFile(storage, { path: finalImagePath }).catch(() => {});   // 문서 저장 실패 시 방금 올린 사진을 남기지 않는다
        throw err;
      }
      await sendNotification(currentUser, docRef.id);
      recordCheckin(currentUser).catch(console.error);
      // 햄찌 보너스 안내 — 오늘 내가 쓴 일기 1편당 밥·간식 +1회(최대 DIARY_BONUS_CAP편). 조회 실패(0)면 안내만 생략.
      const todayCount = await fetchTodayDiaryCount(db, currentUser || "지수");
      const bonus = diaryBonusFor(todayCount);
      const bonusMsg = bonus <= 0 ? ""
        : bonus >= DIARY_BONUS_CAP
          ? `\n🐹 오늘 기록 보너스 최대! 햄찌 밥·간식 +${bonus}`
          : `\n🐹 햄찌 밥·간식 +${bonus}! (오늘 ${todayCount}편 · 최대 ${DIARY_BONUS_CAP}편까지)`;
      alert("추억 저장 완료! 🐷" + bonusMsg);
      setContent(""); setFile(null); setPreview(null); setEmotion("행복");
    } catch (e) {
      console.error("저장 실패:", e);
      alert("저장 중 오류 발생! 다시 시도해 주세요.");
    } finally { setLoading(false); }
  };

  return (
    <Paper elevation={0} sx={{
      p: 3, width: "100%", boxSizing: "border-box", borderRadius: '14px', maxWidth: "none",
      bgcolor: B.cream,
      border: `1.5px solid ${alpha(B.accent, '33')}`,
      backgroundImage: `radial-gradient(circle at 5% 95%, ${alpha(B.peach, '88')} 0%, transparent 40%)`,
      position: "relative", overflow: "visible",
    }}>

      {/* 코너 부리부리 (기존) */}
      <Box component="img" src={buri4} alt="" sx={{
        position: "absolute", top: -28, right: 12, width: 56,
        filter: `drop-shadow(0 3px 8px ${alpha(B.accent, '44')})`,
        animation: "headBob 2s ease-in-out infinite",
        pointerEvents: "none",
      }} />

      {/* 타이틀 */}
      <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 2.5 }}>
        <Typography sx={{
          fontFamily: "'Jua',sans-serif", fontSize: "1.1rem", color: B.accent,
          textShadow: `1px 1px 0 ${alpha(B.skin, '88')}`,
        }}>
          오늘의 기록 ✍️
        </Typography>
      </Stack>
      {/* 일기 → 햄찌 보너스 힌트 (오늘 쓴 일기 1편당 밥·간식 +1회, 최대 DIARY_BONUS_CAP편) */}
      <Typography sx={{
        mt: -1.5, mb: 2, fontSize: "0.72rem", color: alpha(B.dark, '88'),
        fontFamily: "'Noto Sans KR',sans-serif",
      }}>
        🐹 오늘 기록 1편당 햄찌 밥·간식 +1 (최대 {DIARY_BONUS_CAP}편)
      </Typography>

      {/* ── 감정 선택 (부리 이미지 그리드) ────────────────────── */}
      <Box sx={{ mb: 3 }}>
        <Typography sx={{
          mb: 1, color: alpha(B.dark, '88'), fontWeight: 700,
          fontSize: "0.82rem", fontFamily: "'Noto Sans KR',sans-serif",
        }}>
          지금 기분은 어떤가요?
        </Typography>

        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 0.8 }}>
          {emotions.map((em) => {
            const isSelected = emotion === em.label;
            return (
              <Box
                key={em.label}
                onClick={() => { setEmotion(em.label); vibrate(12); }}
                sx={{
                  display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "flex-end",
                  gap: "4px", pt: 0.8, pb: 0.8, px: 0.4,
                  borderRadius: "14px", cursor: "pointer",
                  transition: "background-color 0.18s, border-color 0.18s, box-shadow 0.18s, transform 0.18s",
                  bgcolor: isSelected ? B.pants : B.surface,
                  border: `2px solid ${isSelected ? B.pants : B.lavender}`,
                  boxShadow: isSelected
                    ? `0 4px 14px ${alpha(B.pants, '55')}`
                    : `0 2px 6px ${alpha(B.skin, '44')}`,
                  transform: isSelected ? "scale(1.07) translateY(-2px)" : "scale(1)",
                  "&:hover": {
                    bgcolor: isSelected ? B.pantsHover : B.lavender,
                    transform: "scale(1.07) translateY(-2px)",
                  },
                  "&:active": { transform: "scale(0.94)" },
                }}
              >
                {/* 부리 캐릭터 이미지 */}
                <Box
                  component="img"
                  src={em.buriImg}
                  alt={em.label}
                  sx={{
                    width: 42, height: 42, objectFit: "contain",
                    filter: isSelected
                      ? "drop-shadow(0 2px 6px rgba(0,0,0,0.25)) brightness(1.05)"
                      : "none",
                    transition: "filter 0.18s",
                    animation: isSelected ? "headBob 1.5s ease-in-out infinite" : "none",
                  }}
                />
                <Typography sx={{
                  fontSize: "0.72rem", lineHeight: 1,
                  color: isSelected ? "white" : alpha(B.dark, '99'),
                  fontFamily: "'Noto Sans KR',sans-serif",
                  fontWeight: isSelected ? 700 : 400,
                }}>
                  {em.label}
                </Typography>
              </Box>
            );
          })}
        </Box>

        {/* 선택된 감정 미리보기 배너 */}
        {selectedEm && (
          <Box sx={{
            mt: 1, display: "flex", alignItems: "center", gap: 1,
            bgcolor: `${alpha(B.pants, '11')}`, borderRadius: 3,
            px: 1.5, py: 0.8, border: `1px solid ${alpha(B.pants, '22')}`,
          }}>
            <Box component="img" src={selectedEm.buriImg} alt=""
              sx={{ width: 28, height: 28, objectFit: "contain" }} />
            <Typography sx={{
              fontFamily: "'Noto Sans KR',sans-serif",
              fontSize: "0.78rem", color: B.pants, fontWeight: 600,
            }}>
              {selectedEm.emoji} 오늘의 기분: <b>{selectedEm.label}</b>
            </Typography>
          </Box>
        )}
      </Box>

      {/* 텍스트 입력 */}
      <TextField
        fullWidth multiline rows={4}
        placeholder="어떤 일이 있었나요? 사진과 함께 기록해 보세요! 🐷"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        sx={{
          mb: 2,
          "& .MuiOutlinedInput-root": {
            bgcolor: B.surface, borderRadius: 3,
            fontFamily: "'Noto Sans KR',sans-serif",
            "& fieldset": { borderColor: alpha(B.pants, '33') },
            "&:hover fieldset": { borderColor: alpha(B.pants, '88') },
            "&.Mui-focused fieldset": { borderColor: B.pants },
          },
        }}
      />

      {/* 이미지 미리보기 */}
      {preview && (
        <Box sx={{ position: "relative", width: "100%", mb: 2 }}>
          <img src={preview} alt="미리보기" style={{
            width: "100%", maxHeight: "250px", objectFit: "cover",
            borderRadius: "12px", border: `1.5px solid ${alpha(B.pants, '33')}`,
          }} />
          <IconButton size="small" onClick={handleCancelFile} sx={{
            position: "absolute", top: 8, right: 8,
            bgcolor: "rgba(0,0,0,0.55)", color: "white",
            "&:hover": { bgcolor: "black" },
          }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      )}

      {/* 하단 액션 */}
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <input accept="image/*" id="icon-button-file" type="file"
            style={{ display: "none" }} onChange={handleFileChange} />
          <label htmlFor="icon-button-file">
            <IconButton component="span"
              onPointerDown={(e) => createRipple(e)}
              sx={{
                color: B.pants, bgcolor: B.surface,
                boxShadow: `0 2px 8px ${alpha(B.pants, '22')}`,
                border: `1px solid ${alpha(B.pants, '33')}`,
                position: "relative", overflow: "hidden",
                transition: "transform 0.1s",
                "&:hover": { bgcolor: B.lavender },
                "&:active": { transform: "scale(0.9)" },
              }}>
              <PhotoCamera />
            </IconButton>
          </label>
          <Typography sx={{
            fontSize: "0.72rem", color: alpha(B.dark, '55'),
            fontFamily: "'Noto Sans KR',sans-serif",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {file ? file.name : "사진 첨부"}
          </Typography>
        </Box>

        <Button
          variant="contained"
          endIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
          onClick={handleSave}
          disabled={loading}
          onPointerDown={(e) => { createRipple(e); if (!loading) createBuriPang(e); }}
          sx={{
            bgcolor: B.pants, borderRadius: '999px', px: 3, py: 1,
            fontFamily: "'Jua',sans-serif", fontSize: "1rem",
            width: "100%",
            position: "relative", overflow: "hidden",
            boxShadow: `0 4px 14px ${alpha(B.pants, '44')}`,
            transition: "transform 0.1s, box-shadow 0.1s",
            "&:hover": { bgcolor: B.pantsHover, boxShadow: `0 6px 18px ${alpha(B.pants, '55')}` },
            "&:active": { transform: "scale(0.94)" },
            "&:disabled": { bgcolor: B.skin },
          }}
        >
          {loading ? "전송 중..." : "기록하기 🐷"}
        </Button>
      </Box>

      {/* 하단 커플 장식 */}
      <Box sx={{ textAlign: "center", mt: 2.5, opacity: 0.35 }}>
        <Box component="img" src={buriCouple} alt=""
          sx={{ width: 60, animation: "headBob 3s ease-in-out infinite" }} />
      </Box>
    </Paper>
  );
};

export default DiaryWrite;