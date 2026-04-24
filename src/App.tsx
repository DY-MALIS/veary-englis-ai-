import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  CheckCircle2, 
  ChevronLeft,
  XCircle, 
  Volume2, 
  Mic, 
  MessageSquare,
  HelpCircle,
  ArrowRight,
  TrendingUp,
  Heart,
  Zap,
  Bird,
  Sparkles,
  Bot,
  Pencil,
  Menu,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Level, Exercise, UserStats, INITIAL_LEVELS } from './types';
import { Mascot } from './components/Mascot';
import { getExplanation, textToSpeech, askTutor, generateLevel } from './services/geminiService';
import Markdown from 'react-markdown';

export default function App() {
  const [gameState, setGameState] = useState<'map' | 'lesson' | 'summary'>('map');
  const [levels, setLevels] = useState<Level[]>(() => {
    try {
      const saved = localStorage.getItem('veary_levels_v15');
      return saved ? JSON.parse(saved) : INITIAL_LEVELS;
    } catch {
      return INITIAL_LEVELS;
    }
  });
  const [currentLevel, setCurrentLevel] = useState<Level | null>(null);
  const [currentExerciseIdx, setCurrentExerciseIdx] = useState(0);
  const [userStats, setUserStats] = useState<UserStats>(() => {
    try {
      const saved = localStorage.getItem('veary_stats');
      return saved ? JSON.parse(saved) : { xp: 0, level: 1, lives: 5, streak: 0 };
    } catch {
      return { xp: 0, level: 1, lives: 5, streak: 0 };
    }
  });
  
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [shuffledOptions, setShuffledOptions] = useState<string[]>([]);
  const [isExplaining, setIsExplaining] = useState(false);
  const [showTutor, setShowTutor] = useState(false);
  const [combo, setCombo] = useState(0);
  
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'model', parts: {text: string}[]}[]>([
    {
      role: 'model',
      parts: [{ text: "Hello! I'm Vanny. You can ask me questions about lessons or even ask me to teach you specific grammar! (e.g., 'Teach me about Past Tense')\nសួស្តី! ខ្ញុំគឺ Vanny។ អ្នកអាចសួរខ្ញុំអំពីមេរៀន ឬសុំឲ្យខ្ញុំបង្រៀនវេយ្យាករណ៍ជាក់លាក់ណាមួយបាន! (ឧទាហរណ៍៖ 'បង្រៀនខ្ញុំអំពី Past Tense')" }]
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mistakes, setMistakes] = useState<Exercise[]>([]);
  const [baseLevelLength, setBaseLevelLength] = useState(0);
  const [toast, setToast] = useState<{message: string, type: 'error' | 'success'} | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 1024);
  const [isTutorOpen, setIsTutorOpen] = useState(window.innerWidth > 1280);
  const [resumeCode, setResumeCode] = useState('');
  const [showResumeInput, setShowResumeInput] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 1024) {
        setIsSidebarOpen(false);
        setIsTutorOpen(false);
      } else {
        setIsSidebarOpen(true);
        setIsTutorOpen(window.innerWidth > 1280);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleResume = () => {
    if (!resumeCode.trim()) return;
    
    // Support formats like CODE-L2 or just L2 or 2
    const normalized = resumeCode.toUpperCase().replace('CODE-', '').replace('L', '');
    const levelId = parseInt(normalized);

    if (isNaN(levelId)) {
      setToast({ message: "កូដមិនត្រឹមត្រូវ! (Invalid Code Format)", type: 'error' });
      return;
    }

    const targetLevel = levels.find(l => l.id === levelId);

    if (!targetLevel) {
      setToast({ message: "រកមិនឃើញមេរៀននេះទេ! (Level Not Found)", type: 'error' });
      return;
    }

    // Unlock all levels up to this point
    const updatedLevels = levels.map(l => ({
      ...l,
      isLocked: l.id > levelId,
      isCompleted: l.id < levelId
    }));

    setLevels(updatedLevels);
    setToast({ message: `បានបន្តទៅមេរៀនទី ${levelId}! (Resumed to Level ${levelId})`, type: 'success' });
    setShowResumeInput(false);
    setResumeCode('');
  };

  const [isChatRecording, setIsChatRecording] = useState(false);

  const startChatListening = async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setToast({ message: "កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រមុខងារបញ្ជាសម្លេងទេ!", type: 'error' });
      return;
    }

    try {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
      } catch (mediaError: any) {
        console.error("MediaDevices error in chat:", mediaError);
        if (mediaError.name === 'NotFoundError' || mediaError.message?.toLowerCase().includes('device not found')) {
          setToast({ message: "រកមិនឃើញម៉ៃក្រូហ្វូនទេ (សូមដោតម៉ៃក្រូហ្វូន)", type: 'error' });
        } else {
          setToast({ message: "សូមចូលទៅ Settings -> បើកសិទ្ធិប្រើប្រាស់ Microphone", type: 'error' });
        }
        return;
      }

      setIsChatRecording(true);
      const recognition = new SpeechRecognition();
      recognition.lang = 'km-KH'; // Set to Khmer for Chat recognition
      recognition.interimResults = true;
      recognition.continuous = false;
      
      let finalTranscript = "";

      recognition.onstart = () => {
        setIsChatRecording(true);
      }

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
            setChatInput(finalTranscript);
          } else {
            interimTranscript += event.results[i][0].transcript;
            setChatInput(finalTranscript + interimTranscript);
          }
        }
      };

      recognition.onerror = (event: any) => {
        setIsChatRecording(false);
        if (event.error !== 'aborted') {
          setToast({ message: `បញ្ហាមីក្រូហ្វូន៖ ${event.error}`, type: 'error' });
        }
      };

      recognition.onend = () => {
        setIsChatRecording(false);
      };

      recognition.start();
    } catch (e: any) {
      console.error("Failed to start chat recognition", e);
      setIsChatRecording(false);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Persist progress
  useEffect(() => {
    localStorage.setItem('veary_levels_v15', JSON.stringify(levels));
  }, [levels]);

  useEffect(() => {
    localStorage.setItem('veary_stats', JSON.stringify(userStats));
  }, [userStats]);

  // Proactive Vanny Hint (15 seconds idle)
  useEffect(() => {
    if (gameState !== 'lesson' || isAnswered || !currentLevel) return;

    const timer = setTimeout(() => {
       const exercise = currentLevel.exercises[currentExerciseIdx];
       setChatMessages(prev => {
         // Avoid pushing duplicate proactive hints for the same question
         const lastMsg = prev[prev.length - 1]?.parts[0]?.text || "";
         if (lastMsg.includes("Need a hint?")) return prev;
         
         const hintText = `Need a hint? Think about what a "${exercise.correctAnswer}" looks like or how it is used!`;
         
         return [
           ...prev,
           { role: 'model', parts: [{ text: hintText }] }
         ];
       });
    }, 15000);

    return () => clearTimeout(timer);
  }, [currentExerciseIdx, isAnswered, gameState, currentLevel]);

  // Fisher-Yates Shuffle for better randomization
  const shuffleArray = <T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const startLevel = (level: Level) => {
    if (level.isLocked) return;
    new Audio("https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3").play().catch(()=>{});
    setCurrentLevel(level);
    setCurrentExerciseIdx(0);
    setGameState('lesson');
    setCombo(0);
    setSelectedOption(null);
    setSelectedWords([]);
    setIsAnswered(false);
    setIsCorrect(false);
    setTranscript("");
    setMicError(null);
    setMistakes([]);
    setBaseLevelLength(level.exercises.length);
    
    // Initial shuffle
    const firstEx = level.exercises[0];
    
    if (firstEx.options) {
      setShuffledOptions(shuffleArray(firstEx.options));
    }
  };

  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  const startListening = async () => {
    setMicError(null);
    setTranscript("");

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setMicError("Browser របស់អ្នកមិនគាំទ្រទេ (សូមប្រើប្រាស់ Chrome ឬ Safari)");
      return;
    }

    try {
      // 1. Force Browser to ask for permission using MediaDevices API first.
      // This is more reliable for triggering the built-in system prompt on iOS/Android.
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop()); // Stop immediately
      } catch (mediaError: any) {
        console.error("MediaDevices error:", mediaError);
        if (mediaError.name === 'NotFoundError' || mediaError.message?.toLowerCase().includes('device not found')) {
          setMicError("រកមិនឃើញម៉ៃក្រូហ្វូនទេ! សូមភ្ជាប់ម៉ៃក្រូហ្វូនដើម្បីនិយាយ។");
        } else {
          setMicError(`Permission Denied. សូមចូលទៅ Settings -> Browser -> បើក Microphone (អនុញ្ញាត)`);
        }
        return; // Don't proceed if they denied here
      }

      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            const speechToText = event.results[i][0].transcript;
            setTranscript(speechToText);
            handleSpeechResult(speechToText);
          } else {
            interimTranscript += event.results[i][0].transcript;
            setTranscript(interimTranscript);
          }
        }
      };

      recognition.onerror = (event: any) => {
        console.error("Speech Recognition Error", event.error);
        setIsRecording(false);
        
        if (event.error === 'not-allowed') {
          setMicError("មិនមានសិទ្ធិប្រើប្រាស់ (សូមពិនិត្យមើលការអនុញ្ញាតមីក្រូហ្វូនក្នុង Setting)");
        } else if (event.error === 'no-speech') {
          setMicError("មិនលឺសំឡេងទេ ទោះបីម៉ៃក្រូហ្វូនបើកក៏ដោយ (សូមព្យាយាមម្តងទៀត)");
        } else if (event.error === 'network') {
          setMicError("មានបញ្ហាអ៊ីនធឺណិត (សូមពិនិត្យមើលការតភ្ជាប់របស់អ្នក)");
        } else {
          setMicError(`បញ្ហាមីក្រូហ្វូន៖ ${event.error} (សូម Refresh ទំព័រនេះម្តងទៀត)`);
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch (e: any) {
      console.error("Failed to start recognition", e);
      setMicError("មិនអាចបើកមីក្រូហ្វូនបានទេ (សូម Refresh ទំព័រនេះម្តងទៀត)");
      setIsRecording(false);
    }
  };

  const handleSpeechResult = (text: string) => {
    if (!currentLevel) return;
    const exercise = currentLevel.exercises[currentExerciseIdx];
    const target = exercise.correctAnswer.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g,"");
    const result = text.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g,"");
    
    // Simple verification
    const correct = result.includes(target) || target.includes(result);
    
    setIsCorrect(correct);
    setIsAnswered(true);
    setSelectedOption(text); // Use transcript as selection

    if (correct) {
      const newCombo = combo + 1;
      setCombo(newCombo);
      const multiplier = Math.floor(newCombo / 3) + 1;
      setUserStats(prev => ({ ...prev, xp: prev.xp + (10 * multiplier) }));
      
      const audio = new Audio("https://d35aaqx5ub95lt.cloudfront.net/sounds/37d8f0b39fb96ef97600868f070bc0e9.mp3");
      audio.volume = 0.4;
      audio.play().catch(()=>{});

      // Instant Voice feedback 
      nativeSpeak("Correct!");

      if (newCombo >= 2) {
        confetti({ particleCount: 50 });
      }
    } else {
      setMistakes(prev => [...prev, exercise]);
      setCombo(0);
      setUserStats(prev => ({ ...prev, lives: Math.max(0, prev.lives - 1) }));
      
      const audio = new Audio("https://d35aaqx5ub95lt.cloudfront.net/sounds/f0b6ab43969c914f6470aa108a7828de.mp3");
      audio.volume = 0.4;
      audio.play().catch(()=>{});

      // Quick Voice feedback
      setTimeout(() => nativeSpeak("Wrong"), 50);

      const currentFailures = mistakes.filter(m => m.id === exercise.id).length + 1;
      if (currentFailures >= 1) {
         const hintMsg = `Oops, not quite! Here's a hint: It's related to "${exercise.correctAnswer}". Let's learn it together!`;
         setChatMessages(prev => [
           ...prev, 
           { role: 'model', parts: [{ text: hintMsg }] }
         ]);
      }
    }
  };

  const handleAnswerSelect = (option: string) => {
    if (isAnswered) return;
    
    // Play subtle click
    const clickSfx = new Audio("https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3");
    clickSfx.volume = 0.2;
    clickSfx.play().catch(()=>{});

    if (currentExercise?.type === 'listening') {
      setSelectedWords(prev => [...prev, option]);
    } else {
      setSelectedOption(option);
      speak(option);
    }
  };

  const quitLesson = () => {
    setGameState('map');
    setCurrentLevel(null);
    setCurrentExerciseIdx(0);
    setCombo(0);
    setSelectedOption(null);
    setSelectedWords([]);
    setIsAnswered(false);
    setIsCorrect(false);
    setTranscript("");
    setMicError(null);
    setMistakes([]);
  };

  const removeWord = (index: number) => {
    if (isAnswered) return;
    setSelectedWords(prev => prev.filter((_, i) => i !== index));
  };

  const checkAnswer = () => {
    if (!currentLevel || !currentExercise) return;
    
    let correct = false;
    const exercise = currentLevel.exercises[currentExerciseIdx];

    if (exercise.type === 'listening' || exercise.type === 'writing') {
      const userInput = exercise.type === 'listening' ? selectedWords.join(' ') : (selectedOption || "");
      const userSentence = userInput.trim().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g,"").toLowerCase();
      const targetSentence = exercise.correctAnswer.trim().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g,"").toLowerCase();
      correct = userSentence === targetSentence;
    } else {
      if (!selectedOption) return;
      correct = selectedOption.trim().toLowerCase() === exercise.correctAnswer.trim().toLowerCase();
    }
    
    setIsCorrect(correct);
    setIsAnswered(true);
    
    if (correct) {
      const newCombo = combo + 1;
      setCombo(newCombo);
      const multiplier = Math.floor(newCombo / 3) + 1;
      setUserStats(prev => ({ ...prev, xp: prev.xp + (10 * multiplier) }));
      
      const audio = new Audio("https://d35aaqx5ub95lt.cloudfront.net/sounds/37d8f0b39fb96ef97600868f070bc0e9.mp3");
      audio.volume = 0.4;
      audio.play().catch(()=>{});

      // Instant Voice Feedback
      nativeSpeak("Correct!");

      if (newCombo >= 2) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } else {
      setMistakes(prev => [...prev, exercise]);
      setCombo(0);
      setUserStats(prev => ({ ...prev, lives: Math.max(0, prev.lives - 1) }));
      
      const audio = new Audio("https://d35aaqx5ub95lt.cloudfront.net/sounds/f0b6ab43969c914f6470aa108a7828de.mp3");
      audio.volume = 0.4;
      audio.play().catch(()=>{});

      // Quick Voice feedback
      setTimeout(() => nativeSpeak("Wrong"), 50);

      const currentFailures = mistakes.filter(m => m.id === exercise.id).length + 1;
      if (currentFailures >= 1) {
         const hintMsg = `Oops, not quite! Here's a hint: It's related to "${exercise.correctAnswer}". Let's learn it together!`;
         setChatMessages(prev => [
           ...prev, 
           { role: 'model', parts: [{ text: hintMsg }] }
         ]);
      }
    }
  };

  const nextExercise = async () => {
    // Play transition sound
    new Audio("https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3").play().catch(()=>{});
    
    if (!currentLevel) return;
    
    if (currentExerciseIdx < currentLevel.exercises.length - 1) {
      const nextIdx = currentExerciseIdx + 1;
      const nextEx = currentLevel.exercises[nextIdx];
      setCurrentExerciseIdx(nextIdx);
      setSelectedOption(null);
      setSelectedWords([]);
      setIsAnswered(false);
      setIsCorrect(false);
      setExplanation(null);
      
      if (nextEx.options) {
        setShuffledOptions(shuffleArray(nextEx.options));
      }
    } else if (mistakes.length > 0) {
      // Review Mistakes Phase
      const currentMistakes = [...mistakes];
      setMistakes([]); // Reset for the new review attempts
      
      const newLevel = { ...currentLevel, exercises: [...currentLevel.exercises, ...currentMistakes] };
      setCurrentLevel(newLevel);
      setCurrentExerciseIdx(currentExerciseIdx + 1);
      
      const firstMistakeEx = currentMistakes[0];
      setSelectedOption(null);
      setSelectedWords([]);
      setIsAnswered(false);
      setIsCorrect(false);
      setExplanation(null);

      if (firstMistakeEx.options) {
        setShuffledOptions(shuffleArray(firstMistakeEx.options));
      }
    } else {
      // Level Complete
      const isLastLevel = currentLevel.id === levels[levels.length - 1].id;
      
      const nextLevels = levels.map(l => {
        if (l.id === currentLevel.id) return { ...l, isCompleted: true };
        if (l.id === currentLevel.id + 1) return { ...l, isLocked: false };
        return l;
      });

      if (isLastLevel) {
        setIsGenerating(true);
        const nextId = currentLevel.id + 1;
        const newExercises = await generateLevel(nextId);
        
        const newLevel: Level = {
          id: nextId,
          title: `Mastery ${nextId}`,
          description: `AI Generated Challenges ${nextId}`,
          exercises: newExercises,
          isLocked: false,
          isCompleted: false
        };
        
        setLevels([...nextLevels, newLevel]);
        setIsGenerating(false);
      } else {
        setLevels(nextLevels);
      }

      setGameState('summary');
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.5 }
      });
    }
  };

  const handleExplain = async () => {
    if (!currentLevel) return;
    const exercise = currentLevel.exercises[currentExerciseIdx];
    
    // If we have a local explanation, use it first to save API calls
    if (exercise.explanation) {
      setExplanation(exercise.explanation);
      return;
    }

    setIsExplaining(true);
    const expl = await getExplanation(exercise.question, exercise.correctAnswer, selectedOption || "");
    setExplanation(expl);
    setIsExplaining(false);
  };

  const nativeSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      
      // Try to find a female voice
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(v => 
        v.lang.startsWith('en') && 
        (v.name.includes('Female') || v.name.includes('Google US English') || v.name.includes('Samantha') || v.name.includes('Victoria'))
      );
      
      if (femaleVoice) utterance.voice = femaleVoice;
      
      utterance.pitch = 1.1; // Slightly higher for a sweeter tone
      utterance.rate = 0.9;  // Slightly slower for a softer feel
      window.speechSynthesis.speak(utterance);
    }
  };

  const speak = async (text: string) => {
    try {
      const base64Audio = await textToSpeech(text);
      if (!base64Audio) {
        // Fallback to Native Browser TTS if Gemini hits quota
        if ('speechSynthesis' in window) {
          // Cancel any existing speech
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'en-US';
          
          const voices = window.speechSynthesis.getVoices();
          const femaleVoice = voices.find(v => 
            v.lang.startsWith('en') && 
            (v.name.includes('Female') || v.name.includes('Google US English') || v.name.includes('Samantha') || v.name.includes('Victoria'))
          );
          if (femaleVoice) utterance.voice = femaleVoice;
          
          utterance.pitch = 1.1;
          utterance.rate = 0.9;
          window.speechSynthesis.speak(utterance);
          return;
        }
        setToast({ message: "អ្នកដល់ចំនួនកំណត់អតិបរមាប្រចាំថ្ងៃហើយ! សូមព្យាយាមម្តងទៀតនៅថ្ងៃស្អែក។", type: 'error' });
        return;
      }

      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Create a WAV header for PCM 16-bit 24kHz Mono
      // This is the "Nuclear Option" to make the audio playable by ANY browser
      const createWavHeader = (dataLen: number) => {
        const buffer = new ArrayBuffer(44);
        const view = new DataView(buffer);
        
        const writeString = (offset: number, string: string) => {
          for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
          }
        };

        writeString(0, 'RIFF');
        view.setUint32(4, 36 + dataLen, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true); // Mono
        view.setUint16(22, 1, true); // 1 channel
        view.setUint32(24, 24000, true); // Sample rate
        view.setUint32(28, 24000 * 2, true); // Byte rate
        view.setUint16(32, 2, true); // Block align
        view.setUint16(34, 16, true); // Bits per sample
        writeString(36, 'data');
        view.setUint32(40, dataLen, true);
        
        return new Uint8Array(buffer);
      };

      const header = createWavHeader(bytes.length);
      const wavBytes = new Uint8Array(header.length + bytes.length);
      wavBytes.set(header, 0);
      wavBytes.set(bytes, header.length);

      const blob = new Blob([wavBytes], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      
      // Clean up URL object after playing
      audio.onended = () => URL.revokeObjectURL(url);
      
      await audio.play();
    } catch (err) {
      console.error("Audio playback error:", err);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    
    const userMsg = chatInput;
    setChatInput('');
    const newMessages = [...chatMessages, { role: 'user' as const, parts: [{ text: userMsg }] }];
    setChatMessages(newMessages);
    
    setIsTyping(true);
    const tutorResponse = await askTutor(userMsg, newMessages);
    setIsTyping(false);
    
    setChatMessages([...newMessages, { role: 'model' as const, parts: [{ text: tutorResponse || "Error" }] }]);
  };

  const currentExercise = currentLevel?.exercises[currentExerciseIdx];

  return (
    <div 
      className="app-grid min-h-screen font-sans transition-all duration-300"
      style={{ 
        '--sidebar-width': isSidebarOpen ? '320px' : '0px',
        '--tutor-width': isTutorOpen ? '340px' : '0px'
      } as React.CSSProperties}
    >
        <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b-2 border-slate-100 flex items-center justify-between px-4 z-40 shadow-sm">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 transition-colors active:bg-slate-100 rounded-xl"
          >
            <Menu className="text-brand-primary" size={24} />
          </button>
          <div className="flex items-center gap-2">
            <Bird className="text-brand-primary w-6 h-6 animate-float" />
            <span className="text-brand-primary font-black text-lg tracking-tighter uppercase">Veary AI</span>
          </div>
          <button 
            onClick={() => setIsTutorOpen(!isTutorOpen)}
            className="p-2 transition-colors active:bg-slate-100 rounded-xl"
          >
            <Bot className="text-brand-primary" size={24} />
          </button>
        </div>

      {/* Overlay for mobile */}
      {(isSidebarOpen || isTutorOpen) && (
        <div 
          className="lg:hidden fixed inset-0 bg-brand-dark/20 backdrop-blur-sm z-40"
          onClick={() => {
            setIsSidebarOpen(false);
            setIsTutorOpen(false);
          }}
        />
      )}

      {/* Sidebar Navigation: Brand & Levels */}
      <aside className={cn(
        "sidebar-nav overflow-hidden transition-all duration-300", 
        isSidebarOpen ? "opacity-100 open" : "opacity-0 p-0 border-0"
      )}>
        <div className="space-y-8 w-[250px]">
          <div className="bold-title flex items-center justify-between">
            <span>VEARY<br />ENGLISH AI</span>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="bg-slate-100 p-1 rounded-lg hover:bg-slate-200 transition-colors hidden lg:block"
              title="Collapse Menu"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="bg-slate-100 p-1 rounded-lg hover:bg-slate-200 transition-colors lg:hidden"
            >
              <X size={20} />
            </button>
          </div>
          
          <div className="space-y-4">
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">ដំណើរការរបស់អ្នក (Your Journey)</p>
            <div className="space-y-4">
              {levels.map((level) => {
                const isActive = currentLevel?.id === level.id && gameState === 'lesson';
                const isNext = !level.isLocked && !level.isCompleted;
                return (
                  <button
                    key={level.id}
                    onClick={() => startLevel(level)}
                    disabled={level.isLocked}
                    className={cn(
                      "group relative w-full rounded-2xl flex items-center gap-4 text-left p-4 transition-all border-2 border-b-[6px] outline-none",
                      isActive ? "bg-[#DDF4FF] border-[#1CB0F6] text-[#1CB0F6] translate-y-[4px] border-b-2" :
                      level.isLocked ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed border-b-2 translate-y-[4px]" :
                      level.isCompleted ? "bg-[#D7FFB8] border-[#58CC02] text-[#46A302] hover:bg-[#c9fca3] active:border-b-2 active:translate-y-[4px]" :
                      isNext ? "bg-[#FFDF00] border-[#DDAE00] text-[#B08000] hover:bg-[#FFE533] active:border-b-2 active:translate-y-[4px]" :
                      "bg-[#DDF4FF] border-[#B8DFFF] hover:bg-[#CFE8FF]"
                    )}
                  >
                    <div className={cn(
                      "w-12 h-12 rounded-full flex items-center justify-center font-black text-lg border-2 border-b-[4px] shrink-0 transition-transform group-active:translate-y-[2px] group-active:border-b-2",
                      isActive ? "bg-[#1CB0F6] border-[#1899D6] text-white" :
                      level.isLocked ? "bg-slate-200 border-slate-300 text-slate-400" :
                      level.isCompleted ? "bg-[#58CC02] border-[#46A302] text-white" :
                      isNext ? "bg-[#FFC800] border-[#DDAE00] text-white" :
                      "bg-[#DDF4FF] border-[#B8DFFF] text-slate-500"
                    )}>
                      {level.isCompleted ? <CheckCircle2 size={24} className="text-white fill-[#58CC02] drop-shadow-sm" /> : level.id}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black uppercase opacity-75">មេរៀនទី {level.id}</p>
                      <p className="font-black text-sm truncate">{level.title}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-auto pt-8 border-t border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-secondary rounded-full border-2 border-[#DDAE00] shrink-0" />
          <div className="min-w-0">
            <div className="font-black text-sm uppercase truncate">អ្នករៀនអង់គ្លេស</div>
            <div className="text-[10px] font-bold opacity-50 uppercase tracking-tighter truncate">កំណត់ត្រាសិស្ស (Student Profile)</div>
          </div>
        </div>
      </aside>

      <main className="main-content relative">
        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between mb-2 gap-4">
          <div className="flex items-center gap-3">
            {!isSidebarOpen && (
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="bg-[#EAF6FF] border-2 border-[#B8DFFF] border-b-[4px] p-2 rounded-xl active:translate-y-[2px] active:border-b-2 hover:bg-[#DDF4FF] transition-all text-slate-500"
                title="បើកមើលមេរៀន (Open Journey)"
              >
                <ChevronLeft className="rotate-180" size={18} />
              </button>
            )}
            <div className="badge-custom text-[#FF4B4B] !border-[#FFDFE0] bg-[#FFF4F4]">
              <Heart className="w-4 h-4 text-[#FF4B4B] fill-[#FF4B4B]" />
              {userStats.lives}
            </div>
            <div className="badge-custom text-[#FF9600] !border-[#FFECC2] bg-[#FFF9EB]">
              <Zap className="w-4 h-4 text-[#FFC800] fill-[#FFC800]" />
              {userStats.xp} ពិន្ទុ (XP)
            </div>
            <div className="badge-custom text-[#FF7A00] !border-[#FFE5D1] bg-[#FFF5EE]">
              <TrendingUp className="w-4 h-4 text-[#FF7A00]" strokeWidth={3} />
              {combo} ជាប់ៗគ្នា (Combo)
            </div>
          </div>
          
          <div className="hidden sm:block text-[10px] font-black uppercase tracking-widest opacity-30">
            {gameState === 'lesson' 
              ? (currentExerciseIdx >= baseLevelLength ? 'ការសាកល្បងសមត្ថភាព (Mastery Trial)' : `លំហាត់ទី (Task) ${currentExerciseIdx + 1}/${baseLevelLength}`) 
              : 'ផែនទី (Map)'}
          </div>
        </div>

        {gameState === 'map' && (
          <div className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl mx-auto">
            <div className="bg-gradient-to-b from-[#58CC02] to-[#46A302] rounded-[32px] sm:rounded-[40px] border-b-[8px] sm:border-b-[12px] border-[#388200] p-6 sm:p-10 w-full relative overflow-hidden shadow-xl">
               {/* Decorative background circles */}
               <div className="absolute top-[-50px] right-[-50px] w-48 h-48 bg-[#CFE8FF] opacity-30 rounded-full animate-float"></div>
               <div className="absolute bottom-[-50px] left-[-30px] w-32 h-32 bg-[#CFE8FF] opacity-30 rounded-full animate-float" style={{ animationDelay: '1s' }}></div>
               
               <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                 <div className="bg-[#EAF6FF] p-6 rounded-[32px] border-b-[6px] border-[#B8DFFF] inline-block mb-4 shadow-sm animate-float" style={{ animationDuration: '4s' }}>
                   <Mascot 
                    mood="happy" 
                    speechBubble={!levels[0].isCompleted ? "តើអ្នកធ្លាប់រៀនពីមុនទេ? បើមានកូដបន្តមេរៀន សូមបញ្ចូលមកនេះ!" : "រីករាយដែលបានជួបអ្នកម្តងទៀត! តោះបន្តមេរៀន!"} 
                   />
                 </div>
                 
                 <div className="space-y-3">
                   <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-white drop-shadow-md">
                     សូមស្វាគមន៍!
                   </h1>
                   <p className="text-[#D7FFB8] font-black uppercase tracking-widest text-sm sm:text-lg drop-shadow-sm">
                     ចុចជ្រើសរើសមេរៀនបន្ត (Select a level to continue)
                   </p>
                 </div>
                 
                 <div className="pt-6 space-y-4 w-full flex flex-col items-center">
                   <button 
                     onClick={() => startLevel(levels.find(l => !l.isLocked) || levels[0])}
                     className="w-full max-w-sm bg-[#EAF6FF] text-[#58CC02] hover:bg-[#DDF4FF] border-b-[6px] border-[#B8DFFF] font-black py-5 px-10 rounded-2xl active:border-b-0 active:translate-y-[6px] transition-all flex items-center justify-center gap-3 uppercase tracking-wide text-xl shadow-lg"
                   >
                     ចាប់ផ្តើមរៀន (Start Lesson) <Play size={24} fill="currentColor" />
                   </button>

                   {!showResumeInput ? (
                     <button 
                        onClick={() => setShowResumeInput(true)}
                        className="text-white/80 hover:text-white font-bold uppercase text-[10px] tracking-widest transition-all"
                     >
                        តើអ្នកមានកូដបន្តមេរៀនមែនទេ? (Have a Progress Code?)
                     </button>
                   ) : (
                     <div className="flex flex-col items-center gap-3 w-full max-w-sm">
                        <input 
                           type="text"
                           value={resumeCode}
                           onChange={(e) => setResumeCode(e.target.value.toUpperCase())}
                           placeholder="បញ្ចូលកូដបន្ត (Enter Code)"
                           className="w-full bg-white/20 border-2 border-white/30 rounded-xl py-3 px-4 text-white placeholder:text-white/50 text-center font-black focus:outline-none focus:border-white transition-all uppercase"
                        />
                        <div className="flex gap-2 w-full">
                           <button 
                             onClick={() => setShowResumeInput(false)}
                             className="flex-1 bg-slate-800/50 hover:bg-slate-800 text-white font-black py-3 rounded-xl transition-all uppercase text-xs"
                           >
                             បោះបង់
                           </button>
                           <button 
                             onClick={handleResume}
                             className="flex-1 bg-white text-brand-dark hover:bg-slate-100 font-black py-3 rounded-xl transition-all uppercase text-xs"
                           >
                             បន្ត
                           </button>
                        </div>
                     </div>
                   )}
                 </div>
               </div>
            </div>
          </div>
        )}

        {gameState === 'lesson' && currentLevel && currentExercise && (
          <div className="flex-1 flex flex-col w-full max-w-4xl mx-auto px-4 py-6">
            <AnimatePresence mode="wait">
              <motion.div 
                key={currentExerciseIdx}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="flex-1 flex flex-col"
              >
                {/* Header: Progress & Mastery */}
                <div className="flex items-center gap-4 mb-4 sm:mb-8">
                  <button 
                    onClick={quitLesson}
                    className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-all active:scale-95"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden border-2 border-slate-100 shadow-inner">
                    <motion.div 
                      key="progress-bar"
                      initial={{ width: 0 }}
                      animate={{ width: `${(Math.min(currentExerciseIdx + 1, baseLevelLength) / baseLevelLength) * 100}%` }}
                      className="h-full bg-[#58CC02] border-r-4 border-[#46A302]"
                    />
                  </div>
                  <div className="flex items-center gap-2 bg-[#FFD900] px-3 py-1.5 rounded-full border-b-[4px] border-[#CCAD00] shadow-sm">
                    <Zap size={14} className="text-white fill-white" />
                    <span className="font-black text-white text-xs">{userStats.xp}</span>
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-center items-center gap-4 sm:gap-10">
                  {/* Character Bubble */}
                  <div className="flex items-start gap-4 w-full max-w-2xl">
                    <Mascot mood={isAnswered ? (isCorrect ? 'happy' : 'thinking') : 'neutral'} className="w-20 sm:w-32 shrink-0 animate-bounce-subtle" />
                    <div className="relative bg-white border-2 border-[#E5E5E5] p-4 sm:p-6 rounded-[24px] sm:rounded-[28px] shadow-sm flex-1 before:content-[''] before:absolute before:left-[-12px] before:top-8 before:w-6 before:h-6 before:bg-white before:border-l-2 before:border-b-2 before:border-[#E5E5E5] before:rotate-45">
                      <h2 className="text-lg sm:text-2xl font-black text-slate-700 leading-tight">
                        {currentExercise.question}
                      </h2>
                      {currentExercise.questionTranslation && (
                        <p className="text-xs sm:text-sm font-bold text-slate-400 mt-1">
                           {currentExercise.questionTranslation}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Interaction Zone */}
                  <div className="w-full max-w-2xl flex-1 flex flex-col justify-center gap-6">
                    {currentExercise.type === 'image-match' && (
                      <div className="flex flex-col items-center gap-6 sm:gap-8">
                        <motion.div 
                          layout
                          className="w-48 h-48 sm:w-64 sm:h-64 bg-[#EAF6FF] rounded-[32px] sm:rounded-[40px] overflow-hidden border-4 border-b-[8px] sm:border-b-[12px] border-[#B8DFFF] shadow-xl p-6 sm:p-8 relative group cursor-pointer"
                          onClick={() => speak(currentExercise.correctAnswer)}
                        >
                          <img 
                            src={currentExercise.image} 
                            alt="Question" 
                            className="w-full h-full object-contain drop-shadow-2xl group-hover:scale-110 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute bottom-4 right-4 bg-[#1CB0F6] text-white p-2 sm:p-2.5 rounded-xl sm:rounded-2xl shadow-lg">
                            <Volume2 size={20} />
                          </div>
                        </motion.div>
                        
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
                          {shuffledOptions.map((opt) => (
                            <button
                              key={opt}
                              disabled={isAnswered}
                              onClick={() => {
                                handleAnswerSelect(opt);
                                new Audio("https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3").play().catch(()=>{});
                              }}
                              className={cn(
                                "group relative p-3 sm:p-4 border-2 border-b-[4px] sm:border-b-[6px] rounded-xl sm:rounded-2xl font-black text-slate-600 transition-all hover:bg-slate-50 active:translate-y-[2px] active:border-b-2 sm:active:border-b-4",
                                selectedOption === opt 
                                  ? "bg-[#DDF4FF] border-[#1CB0F6] text-[#1CB0F6] scale-[1.02] shadow-md" 
                                  : "bg-white border-[#E5E5E5]"
                              )}
                            >
                              <div className="flex flex-col items-center">
                                <span className="text-base sm:text-lg uppercase tracking-tight">{opt}</span>
                                {currentExercise.optionTranslations?.[opt] && (
                                  <span className="text-[10px] text-slate-400 normal-case opacity-0 group-hover:opacity-100 transition-opacity">
                                    {currentExercise.optionTranslations[opt]}
                                  </span>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {currentExercise.type === 'listening' && (
                      <div className="flex flex-col gap-6 sm:gap-8">
                        <motion.button 
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => speak(currentExercise.audioText || "")}
                          className="mx-auto w-20 h-20 sm:w-24 sm:h-24 bg-[#1CB0F6] text-white rounded-[24px] sm:rounded-[32px] border-b-[6px] sm:border-b-[8px] border-[#1899D6] flex items-center justify-center shadow-lg transition-all active:border-b-0 active:translate-y-[8px]"
                        >
                          <Volume2 size={32} />
                        </motion.button>

                        <div className="min-h-[100px] sm:min-h-[140px] p-4 sm:p-6 bg-slate-50 rounded-[28px] sm:rounded-[32px] border-4 border-slate-200 border-dashed flex flex-wrap gap-2 sm:gap-3 items-center justify-center relative shadow-inner">
                          <AnimatePresence>
                            {selectedWords.length === 0 && (
                              <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="text-slate-400 font-black uppercase tracking-widest text-[9px] sm:text-xs italic text-center px-4"
                              >
                                ចុចលើពាក្យខាងក្រោមដើម្បីរៀបចំ (Build the sentence)
                              </motion.div>
                            )}
                            {selectedWords.map((word, i) => (
                              <motion.button
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.5, opacity: 0 }}
                                layout
                                key={`${word}-${i}`}
                                onClick={() => removeWord(i)}
                                disabled={isAnswered}
                                className="bg-white border-2 border-[#E5E5E5] border-b-[4px] px-3 sm:px-6 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl font-black text-sm sm:text-base text-slate-700 uppercase hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-all active:translate-y-[2px] active:border-b-2"
                              >
                                {word}
                              </motion.button>
                            ))}
                          </AnimatePresence>
                        </div>

                        <div className="flex flex-wrap gap-2 sm:gap-3 justify-center">
                          {shuffledOptions.map((opt, i) => {
                             const countInSelected = selectedWords.filter(w => w === opt).length;
                             const totalInOptions = currentExercise.options?.filter(w => w === opt).length || 0;
                             const isUsed = countInSelected >= totalInOptions;

                             return (
                              <motion.button
                                whileHover={!isUsed ? { y: -2 } : {}}
                                key={`${opt}-${i}`}
                                disabled={isAnswered || isUsed}
                                onClick={() => handleAnswerSelect(opt)}
                                className={cn(
                                  "px-3 sm:px-6 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl border-2 border-b-[4px] font-black uppercase text-xs sm:text-sm transition-all",
                                  isUsed 
                                    ? "bg-slate-100 border-slate-100 text-slate-100 pointer-events-none" 
                                    : "bg-white border-[#E5E5E5] text-slate-600 hover:border-brand-primary active:translate-y-[2px] active:border-b-2"
                                )}
                              >
                                {opt}
                              </motion.button>
                             );
                          })}
                        </div>
                      </div>
                    )}

                    {currentExercise.type === 'speaking' && (
                      <div className="flex flex-col items-center gap-6 p-6 sm:p-8 bg-[#EAF6FF] rounded-[28px] sm:rounded-[32px] border-2 border-b-[8px] border-[#B8DFFF]">
                        <div className="flex flex-col items-center gap-2">
                          <button 
                            onClick={() => speak(currentExercise.audioText || "")}
                            className="p-3 bg-[#1CB0F6] text-white rounded-full border-b-[4px] border-[#1899D6] active:translate-y-[2px] active:border-b-0 hover:bg-[#1899D6] transition-all"
                          >
                            <Volume2 size={20} />
                          </button>
                          <div className="text-2xl sm:text-3xl font-black text-brand-primary uppercase italic">"{currentExercise.audioText}"</div>
                        </div>
                        
                        <motion.button
                          animate={isRecording ? { 
                            scale: [1, 1.1, 1],
                            boxShadow: ["0px 0px 0px 0px rgba(136,204,0,0)", "0px 0px 20px 10px rgba(136,204,0,0.4)", "0px 0px 0px 0px rgba(136,204,0,0)"]
                          } : {}}
                          transition={isRecording ? { repeat: Infinity, duration: 1.5 } : {}}
                          onClick={startListening}
                          disabled={isAnswered || isRecording}
                          className={cn(
                            "relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center border-b-[8px] transition-all active:translate-y-[8px] active:border-b-0",
                            isRecording ? "bg-[#FF4B4B] text-white border-[#EA2B2B]" : "bg-[#FFD900] text-white border-[#CCAD00]",
                            isAnswered && "opacity-50 grayscale cursor-not-allowed"
                          )}
                        >
                          <Mic size={32} className={cn("sm:w-10 sm:h-10", isRecording && "animate-pulse")} />
                        </motion.button>
                        <p className="font-black text-slate-500 uppercase tracking-widest text-[9px] sm:text-[10px]">
                          {isRecording ? "កំពុងស្តាប់... (Listening...)" : "ចុចដើម្បីនិយាយ (Tap to speak)"}
                        </p>
                        
                        {transcript && (
                          <div className="bg-white/50 px-4 py-2 rounded-xl border border-[#B8DFFF] flex gap-2 items-center">
                            <span className="text-[10px] text-slate-400 font-bold uppercase">ឮ (Heard):</span>
                            <span className="font-black text-[#1CB0F6] italic">{transcript}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {currentExercise.type === 'writing' && (
                      <div className="flex flex-col items-center gap-6 p-6 sm:p-8">
                         <button 
                            onClick={() => speak(currentExercise.audioText || "")}
                            className="p-5 sm:p-6 bg-[#FFD900] text-white rounded-[24px] sm:rounded-[32px] border-b-[8px] border-[#CCAD00] hover:bg-[#FFC800] active:translate-y-[4px] active:border-b-4 transition-all"
                          >
                            <Volume2 size={32} />
                          </button>
                          <div className="w-full relative px-4">
                            <input
                              type="text"
                              value={selectedOption || ""}
                              onChange={(e) => !isAnswered && setSelectedOption(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && selectedOption?.trim() && !isAnswered && checkAnswer()}
                              placeholder="វាយបញ្ចូលទីនេះ..."
                              disabled={isAnswered}
                              className="w-full bg-slate-50 border-2 border-b-[6px] border-slate-200 rounded-[28px] py-6 sm:py-10 px-6 text-2xl sm:text-3xl font-black text-center focus:outline-none focus:border-brand-primary transition-all"
                              autoFocus
                            />
                          </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="mt-auto px-2 pt-6">
                  {isAnswered && (
                    <motion.div 
                      initial={{ opacity: 0, y: 50 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "p-4 sm:p-6 rounded-[24px] border-2 border-b-[6px] flex flex-col sm:flex-row items-center gap-4 sm:gap-6 mb-6",
                        isCorrect ? "bg-[#D7FFB8] border-[#58CC02] text-[#58CC02]" : "bg-[#FFDFE0] border-[#FF4B4B] text-[#FF4B4B]"
                      )}
                    >
                      <div className={cn(
                        "w-12 h-12 rounded-full flex items-center justify-center bg-white shadow-sm shrink-0",
                        isCorrect ? "text-[#58CC02]" : "text-[#FF4B4B]"
                      )}>
                        {isCorrect ? <Sparkles /> : <XCircle />}
                      </div>
                      <div className="flex-1 text-center sm:text-left">
                        <p className="font-black text-lg sm:text-xl uppercase tracking-tighter">
                          {isCorrect ? 'ត្រឹមត្រូវ! (Correct!)' : 'មិនត្រឹមត្រូវ (Incorrect)'}
                        </p>
                        <p className="text-xs sm:text-sm font-bold opacity-75">
                           ចម្លើយ៖ {currentExercise.correctAnswer}
                        </p>
                      </div>
                      <button 
                        onClick={handleExplain}
                        className={cn(
                          "w-full sm:w-auto px-6 py-3 rounded-2xl text-xs font-black uppercase text-white shadow-md active:translate-y-[2px]",
                          isCorrect ? "bg-[#58CC02]" : "bg-[#FF4B4B]"
                        )}
                      >
                        ការពន្យល់ (Explain)
                      </button>
                    </motion.div>
                  )}

                  <div className={cn(
                    "flex flex-col sm:flex-row gap-4 items-center p-4 rounded-[28px]",
                    isAnswered ? "bg-transparent" : "bg-slate-50 border-t-2 border-slate-100"
                  )}>
                    <div className="hidden sm:block flex-1 text-xs font-bold text-slate-400">
                      ចុច Enter ដើម្បីពិនិត្យ ឬបន្ត
                    </div>
                    {!isAnswered ? (
                      <button 
                        disabled={
                          currentExercise.type === 'listening' 
                            ? selectedWords.length === 0 
                            : currentExercise.type === 'writing'
                              ? !(selectedOption?.trim())
                              : !selectedOption && !isRecording
                        }
                        onClick={checkAnswer}
                        className="w-full sm:w-auto btn-primary px-12 py-4"
                      >
                        ពិនិត្យមើល (Check)
                      </button>
                    ) : (
                      <button 
                        onClick={nextExercise} 
                        className="w-full sm:w-auto btn-primary px-12 py-4 shadow-xl"
                      >
                        បន្ត (Continue) <ArrowRight />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {gameState === 'summary' && currentLevel && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-center w-full max-w-2xl mx-auto px-6"
          >
            <div className="bg-gradient-to-b from-[#1CB0F6] to-[#1899D6] rounded-[40px] border-b-[12px] border-[#147AB3] p-8 sm:p-12 w-full text-center relative overflow-hidden shadow-2xl">
               <div className="relative z-10 space-y-8 flex flex-col items-center">
                 <div className="bg-white/20 p-6 rounded-full border-4 border-white/30 backdrop-blur-sm">
                   <Zap size={64} className="text-[#FFD900] fill-[#FFD900]" />
                 </div>
                 
                 <div className="space-y-2">
                   <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tight text-white italic">អបអរសាទរ!</h1>
                   <p className="text-white/80 font-black text-sm uppercase tracking-widest">អ្នកបានបញ្ជប់មេរៀននេះ</p>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4 w-full">
                    <div className="bg-white/10 p-6 rounded-3xl border border-white/20 backdrop-blur-sm">
                       <div className="text-4xl font-black text-[#FFD900]">+50</div>
                       <div className="text-white/60 font-black text-[10px] uppercase">XP</div>
                    </div>
                    <div className="bg-white/10 p-6 rounded-3xl border border-white/20 backdrop-blur-sm">
                       <div className="text-4xl font-black text-white">100%</div>
                       <div className="text-white/60 font-black text-[10px] uppercase">ត្រឹមត្រូវ</div>
                    </div>
                 </div>
                 
                 <button 
                   onClick={() => {
                     const nextId = currentLevel.id + 1;
                     const nextLevel = levels.find(l => l.id === nextId);
                     if (nextLevel && !nextLevel.isLocked) {
                       startLevel(nextLevel);
                     } else {
                       setGameState('map');
                     }
                   }} 
                   className="w-full bg-white text-[#1CB0F6] hover:bg-slate-50 border-b-[8px] border-slate-200 font-black py-5 rounded-2xl active:border-b-0 active:translate-y-[8px] transition-all uppercase tracking-wide text-xl"
                 >
                    បន្ត (Continue)
                 </button>
               </div>
            </div>
          </motion.div>
        )}
        {isGenerating && (
          <div className="fixed inset-0 bg-brand-dark/80 backdrop-blur-md z-[100] flex flex-col items-center justify-center text-white space-y-4">
             <Mascot mood="thinking" className="scale-150" />
             <div className="text-2xl font-black uppercase tracking-widest animate-pulse">កំពុងបង្កើតមេរៀនថ្មី... (Generating New Lessons...)</div>
             <p className="text-slate-400 font-bold uppercase text-[10px]">AI កំពុងរៀបចំលំហាត់បន្ទាប់ជូនអ្នក (AI is crafting your next challenge)</p>
          </div>
        )}

         {/* Global Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
              className={cn(
                "fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] px-6 py-4 rounded-2xl shadow-xl font-black uppercase text-sm flex items-center gap-3 min-w-[300px]",
                toast.type === 'error' ? "bg-red-500 text-white" : "bg-green-500 text-white"
              )}
            >
              {toast.type === 'error' ? <XCircle size={20} /> : <CheckCircle2 size={20} />}
              {toast.message}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* AI Panel (Desktop Sidebar / Mobile Draggable Drawer) */}
      <AnimatePresence>
        {isTutorOpen && (
          <motion.aside 
            initial={window.innerWidth < 1024 ? { y: '100%' } : { x: '100%', opacity: 0 }}
            animate={window.innerWidth < 1024 ? { y: 0 } : { x: 0, opacity: 1 }}
            exit={window.innerWidth < 1024 ? { y: '100%' } : { x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            drag={window.innerWidth < 1024 ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.1}
            onDragEnd={(_, info) => {
              if (window.innerWidth < 1024 && info.offset.y > 100) {
                setIsTutorOpen(false);
              }
            }}
            className={cn(
              "ai-panel flex flex-col z-50",
              window.innerWidth < 1024 ? "fixed inset-0 top-[15%] bg-white rounded-t-[40px] shadow-[0_-20px_50px_-15px_rgba(0,0,0,0.2)] p-8 pt-10" : "w-[360px] sticky top-0"
            )}
          >
            {/* Mobile Draggable Handle */}
            {window.innerWidth < 1024 && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-slate-200 rounded-full cursor-grab active:cursor-grabbing mb-6" />
            )}

            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#1CB0F6]/10 rounded-2xl flex items-center justify-center border-2 border-brand-primary">
                  <Bot className="text-brand-primary" size={28} />
                </div>
                <div>
                  <h3 className="font-black uppercase tracking-tighter text-slate-800 text-lg leading-none">គ្រូ AI Vanny</h3>
                  <span className="text-[9px] font-black text-green-500 uppercase flex items-center gap-1 mt-1">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> វ៉ាន់នី កំពុងរង់ចាំសំនួរ (Online)
                  </span>
                </div>
              </div>
              <button 
                 onClick={() => setIsTutorOpen(false)}
                 className="p-2 bg-slate-100 rounded-xl hover:bg-slate-200 transition-all text-slate-500"
              >
                <X size={20} />
              </button>
            </div>

        {/* Explanation / Chat history Area */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {explanation && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-brand-primary/5 border-2 border-brand-primary p-5 rounded-2xl relative"
            >
              <div className="font-black text-brand-primary uppercase text-[10px] mb-2 tracking-widest">ការពន្យល់របស់គ្រូ (Tutor Explanation)</div>
              <div className="text-sm leading-relaxed">
                <Markdown>{explanation}</Markdown>
              </div>
            </motion.div>
          )}

          {chatMessages.length === 0 && !explanation && (
             <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-6 rounded-3xl text-center">
                <p className="text-slate-400 text-sm italic">
                   សួរសំណួរមកកាន់ខ្ញុំ! ឧទាហរណ៍៖ តើ "a" ល្អជាង "an" យ៉ាងដូចម្តេច? (Ask me anything!)
                </p>
             </div>
          )}

          {chatMessages.map((msg, i) => (
            <div key={i} className={cn(
              "flex flex-col gap-1",
              msg.role === 'user' ? "items-end" : "items-start"
            )}>
              <div className={cn(
                "max-w-[90%] p-4 rounded-2xl text-sm font-bold shadow-sm border-2",
                msg.role === 'user' ? "bg-brand-dark text-white border-brand-dark" : "bg-[#DDF4FF] text-slate-700 border-[#B8DFFF] shadow-sm"
              )}>
                <div>
                  <Markdown>{msg.parts[0].text}</Markdown>
                </div>
              </div>
              {msg.role === 'model' && (
                <button 
                  onClick={() => speak(msg.parts[0].text)}
                  className="text-[10px] uppercase font-black tracking-widest text-brand-primary flex items-center gap-1 hover:opacity-70 px-2"
                >
                  <Volume2 size={12} /> ស្តាប់
                </button>
              )}
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-[#EAF6FF] border-2 border-[#D0E8FF] p-4 rounded-2xl flex gap-1 shadow-inner">
                 <div className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce" />
                 <div className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce [animation-delay:0.2s]" />
                 <div className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mb-2">
           {['បង្រៀនវេយ្យាករណ៍ (Teach Grammar)', 'ពន្យល់ពាក្យ (Explain Vocab)', 'សន្ទនា (Practice Chat)'].map((chip) => (
             <button 
               key={chip}
               onClick={() => {
                 setChatInput(chip);
               }}
               className="text-[9px] font-black uppercase tracking-widest bg-[#EAF6FF] border border-[#B8DFFF] px-3 py-1.5 rounded-full text-brand-primary hover:bg-[#DDF4FF] transition-all"
             >
               {chip}
             </button>
           ))}
        </div>
        <form onSubmit={handleChat} className="mt-auto pt-4 border-t border-slate-100 flex gap-2">
          <button 
            type="button"
            onClick={startChatListening}
            disabled={isChatRecording}
            className={cn(
              "shrink-0 bg-brand-secondary p-3 rounded-xl border-b-[4px] border-[#DDAE00] flex items-center justify-center transition-all hover:bg-[#FFD633] active:translate-y-[2px] active:border-b-2",
              isChatRecording ? "animate-pulse bg-red-400 border-red-600 border-b-2 translate-y-[2px] text-white" : ""
            )}
            title="និយាយជាភាសាខ្មែរ"
          >
            <Mic size={20} className={isChatRecording ? "animate-bounce" : ""} />
          </button>
          <div className="relative flex-1">
            <input 
              type="text" 
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={isChatRecording ? "កំពុងស្តាប់ (Listening)..." : "សួរ ឬប្រាប់វ៉ាន់នីឲ្យបង្រៀន... (Ask/Teach me...)"}
              disabled={isChatRecording}
              className="w-full border-2 border-slate-200 border-b-[4px] rounded-2xl p-4 pr-12 text-sm font-bold outline-none focus:border-[#1CB0F6] disabled:opacity-50 transition-all"
            />
            <button 
              type="submit" 
              disabled={!chatInput.trim() || isChatRecording} 
              className="absolute right-3 top-3 bg-brand-primary p-2 rounded-lg text-brand-dark font-black disabled:opacity-30"
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </motion.aside>
     )}
    </AnimatePresence>
  </div>
  );
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
