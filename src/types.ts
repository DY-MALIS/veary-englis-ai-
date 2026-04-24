import { Type } from "@google/genai";

export type ExerciseType = 'image-match' | 'listening' | 'speaking' | 'writing';

export interface Exercise {
  id: string;
  type: ExerciseType;
  question: string;
  questionTranslation?: string;
  options?: string[];
  optionTranslations?: Record<string, string>;
  correctAnswer: string;
  image?: string;
  audioText?: string;
  explanation?: string;
}

export interface Level {
  id: number;
  title: string;
  description: string;
  exercises: Exercise[];
  isLocked: boolean;
  isCompleted: boolean;
}

export interface UserStats {
  xp: number;
  level: number;
  lives: number;
  streak: number;
}

export const INITIAL_LEVELS: Level[] = [
  {
    id: 1,
    title: "មេរៀនមូលដ្ឋាន (Basic Lessons)",
    description: "ពាក្យនិងប្រយោគទូទៅ (Common fruits and phrases)",
    isLocked: false,
    isCompleted: false,
    exercises: [
      {
        id: "e1",
        type: "image-match",
        question: "Select the correct word for this object:",
        questionTranslation: "ជ្រើសរើសពាក្យត្រឹមត្រូវសម្រាប់វត្ថុនេះ៖",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20an%20Apple%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Banana", "Apple", "Orange", "Grape"],
        optionTranslations: {
          "Banana": "ចេក",
          "Apple": "ប៉ោម", // correct alignment!
          "Orange": "ក្រូច",
          "Grape": "ទំពាំងបាយជូរ"
        },
        correctAnswer: "Apple",
        explanation: "The word 'Apple' refers to the fruit. We use 'An' before words starting with vowels (a, e, i, o, u), like 'An apple'."
      },
      {
        id: "e2",
        type: "listening",
        question: "Arrange the sentence you hear:",
        questionTranslation: "រៀបចំប្រយោគដែលអ្នកបានឮ៖",
        audioText: "Hello, how are you?",
        options: ["Hello,", "how", "are", "you?"],
        correctAnswer: "Hello, how are you?",
        explanation: "This is a basic greeting. 'How are you?' is used to ask about someone's well-being."
      },
      {
        id: "e3",
        type: "speaking",
        question: "Say the word clearly:",
        questionTranslation: "និយាយពាក្យនេះឱ្យច្បាស់៖",
        audioText: "Banana",
        correctAnswer: "Banana",
        explanation: "'Banana' is a common yellow fruit."
      },
      {
        id: "e1_4",
        type: "image-match",
        question: "Which one is an 'Orange'?",
        questionTranslation: "តើមួយណាជា 'Orange' (ក្រូច)?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20an%20Orange%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Mango", "Lemon", "Orange", "Pineapple"],
        optionTranslations: {
          "Mango": "ស្វាយ",
          "Lemon": "ក្រូចឆ្មា",
          "Orange": "ក្រូច",
          "Pineapple": "ម្នាស់"
        },
        correctAnswer: "Orange",
        explanation: "'Orange' is both a fruit and a color."
      },
      {
        id: "e1_5",
        type: "listening",
        question: "Listen and reorder the words:",
        questionTranslation: "ស្តាប់និងរៀបចំតម្រៀបពាក្យទាំងនេះឡើងវិញ៖",
        audioText: "Good morning",
        options: ["Good", "morning"],
        correctAnswer: "Good morning",
        explanation: "'Good morning' is a polite way to greet someone early in the day."
      },
      {
        id: "e1_6",
        type: "writing",
        question: "Listen and type the phrase:",
        questionTranslation: "ស្តាប់រួចវាយបញ្ចូលឃ្លា៖",
        audioText: "Hello",
        correctAnswer: "Hello",
        explanation: "'Hello' is the standard way to say hi."
      },
      {
        id: "e1_7",
        type: "image-match",
        question: "What is this fruit?",
        questionTranslation: "តើផ្លែឈើនេះជាអ្វី?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Mango%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Apple", "Mango", "Peach", "Plum"],
        optionTranslations: {
          "Apple": "ប៉ោម",
          "Mango": "ស្វាយ",
          "Peach": "ផ្លែប៉េស",
          "Plum": "ផ្លែព្រូន"
        },
        correctAnswer: "Mango",
        explanation: "Mango is a very popular fruit in Cambodia!"
      },
      {
        id: "e1_8",
        type: "listening",
        question: "Reorder the greeting:",
        questionTranslation: "រៀបចំតម្រៀបពាក្យជម្រាបសួរ៖",
        audioText: "Good afternoon",
        options: ["Good", "afternoon"],
        correctAnswer: "Good afternoon",
        explanation: "'Good afternoon' is used from noon until around sunset."
      },
      {
        id: "e1_9",
        type: "speaking",
        question: "Speak clearly:",
        questionTranslation: "និយាយឱ្យច្បាស់៖",
        audioText: "Thank you",
        correctAnswer: "Thank you",
        explanation: "Always say 'Thank you' to show gratitude."
      },
      {
        id: "e1_10",
        type: "writing",
        question: "Listen and write:",
        questionTranslation: "ស្តាប់និងសរសេរ៖",
        audioText: "Goodbye",
        correctAnswer: "Goodbye",
        explanation: "Use 'Goodbye' when leaving."
      },
      {
        id: "e1_11",
        type: "image-match",
        question: "Select the 'Banana':",
        questionTranslation: "ជ្រើសរើស 'Banana' (ចេក)៖",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Banana%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Apple", "Banana", "Orange", "Grape"],
        optionTranslations: {
          "Apple": "ប៉ោម",
          "Banana": "ចេក",
          "Orange": "ក្រូច",
          "Grape": "ទំពាំងបាយជូរ"
        },
        correctAnswer: "Banana",
        explanation: "Bananas are long and yellow."
      },
      {
        id: "e1_12",
        type: "listening",
        question: "Type what you hear:",
        questionTranslation: "វាយអ្វីដែលអ្នកបានឮ៖",
        audioText: "I am happy",
        options: ["I", "am", "happy"],
        correctAnswer: "I am happy",
        explanation: "'Happy' is a feeling of joy."
      },
      {
        id: "e1_13",
        type: "speaking",
        question: "Say this clearly:",
        questionTranslation: "និយាយឃ្លានេះឱ្យច្បាស់៖",
        audioText: "Orange fruit",
        correctAnswer: "Orange fruit",
        explanation: "This describes the fruit named orange."
      },
      {
        id: "e1_14",
        type: "writing",
        question: "Listen and type:",
        questionTranslation: "ស្តាប់រួចវាយបញ្ចូល៖",
        audioText: "I eat an apple",
        correctAnswer: "I eat an apple",
        explanation: "This sentence shows the action of eating fruit."
      },
      {
        id: "e1_15",
        type: "image-match",
        question: "What is this purple fruit?",
        questionTranslation: "តើផ្លែឈើពណ៌ស្វាយនេះជាអ្វី?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20Grapes%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Apple", "Mango", "Grapes", "Orange"],
        optionTranslations: {
          "Apple": "ប៉ោម",
          "Mango": "ស្វាយ",
          "Grapes": "ទំពាំងបាយជូរ",
          "Orange": "ក្រូច"
        },
        correctAnswer: "Grapes",
        explanation: "Grapes grow in bunches."
      }
    ]
  },
  {
    id: 2,
    title: "ជីវិតប្រចាំថ្ងៃ (Daily Life)",
    description: "វត្ថុប្រើប្រាស់ក្នុងផ្ទះទូទៅ (Common house objects)",
    isLocked: true,
    isCompleted: false,
    exercises: [
      {
        id: "e4",
        type: "image-match",
        question: "Which word matches this image?",
        questionTranslation: "តើពាក្យណាមួយដែលត្រូវនឹងរូបភាពនេះ?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Chair%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Table", "Chair", "Bed", "Sofa"],
        optionTranslations: {
          "Table": "តុ",
          "Chair": "កៅអី",
          "Bed": "គ្រែ",
          "Sofa": "សាឡុង"
        },
        correctAnswer: "Chair",
        explanation: "A 'Chair' is something you sit on."
      },
      {
        id: "e5",
        type: "image-match",
        question: "What is this object?",
        questionTranslation: "តើនេះជារបស់អ្វី?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Table%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Desk", "Door", "Window", "Table"],
        optionTranslations: {
          "Desk": "តុធ្វើការ",
          "Door": "ទ្វារ",
          "Window": "បង្អួច",
          "Table": "តុ"
        },
        correctAnswer: "Table",
        explanation: "A 'Table' usually has four legs and a flat top."
      },
      {
        id: "e6",
        type: "listening",
        question: "What did the speaker say?",
        questionTranslation: "តើអ្នកនិយាយនោះបាននិយាយអ្វី?",
        audioText: "I sleep on a bed",
        options: ["I", "sleep", "on", "a", "bed"],
        correctAnswer: "I sleep on a bed",
        explanation: "This sentence describes the act of sleeping. 'Bed' is the furniture used for sleep."
      },
      {
        id: "e7",
        type: "speaking",
        question: "Repeat this sentence:",
        questionTranslation: "សូមអានឃ្លានេះឡើងវិញ៖",
        audioText: "Open the door",
        correctAnswer: "Open the door",
        explanation: "'Open' is the action, and 'door' is the object."
      },
      {
        id: "e8",
        type: "image-match",
        question: "What is this?",
        questionTranslation: "តើនេះជាអ្វី?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Lamp%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Light", "Bulb", "Lamp", "Clock"],
        optionTranslations: {
          "Light": "ពន្លឺ",
          "Bulb": "អំពូល",
          "Lamp": "ចង្កៀង",
          "Clock": "នាឡិកា"
        },
        correctAnswer: "Lamp",
        explanation: "A 'Lamp' is a source of artificial light."
      },
      {
        id: "e9",
        type: "writing",
        question: "Type the phrase you hear:",
        questionTranslation: "វាយប្រយោគដែលអ្នកបានឮ៖",
        audioText: "I have a chair",
        correctAnswer: "I have a chair",
        explanation: "This sentence shows possession of a chair."
      },
      {
        id: "e10",
        type: "image-match",
        question: "What is this on the wall?",
        questionTranslation: "តើរបស់នេះនៅលើជញ្ជាំងគឺជាអ្វី?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Clock%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Watch", "Mirror", "Clock", "Picture"],
        optionTranslations: {
          "Watch": "នាឡិកាដៃ",
          "Mirror": "កញ្ចក់",
          "Clock": "នាឡិកាជញ្ជាំង",
          "Picture": "រូបភាព"
        },
        correctAnswer: "Clock",
        explanation: "A 'Clock' tells you the time."
      },
      {
        id: "e11",
        type: "listening",
        question: "Reorder the sentence:",
        questionTranslation: "តម្រៀបប្រយោគឡើងវិញ៖",
        audioText: "Close the window",
        options: ["Close", "the", "window"],
        correctAnswer: "Close the window",
        explanation: "Closing a window keeps the room safe and quiet."
      },
      {
        id: "e12",
        type: "speaking",
        question: "Pronounce this furniture:",
        questionTranslation: "បញ្ចេញសំឡេងឈ្មោះគ្រឿងសង្ហារឹមនេះ៖",
        audioText: "Shelf",
        correctAnswer: "Shelf",
        explanation: "A 'Shelf' is used to store books or items."
      },
      {
        id: "e13",
        type: "image-match",
        question: "What is this for sleeping?",
        questionTranslation: "តើរបស់នេះសម្រាប់គេងគឺជាអ្វី?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Bed%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Bed", "Chair", "Sofa", "Table"],
        optionTranslations: {
          "Bed": "គ្រែ",
          "Chair": "កៅអី",
          "Sofa": "សាឡុង",
          "Table": "តុ"
        },
        correctAnswer: "Bed",
        explanation: "A bed is for resting and sleeping."
      },
      {
        id: "e14",
        type: "listening",
        question: "Arrange the words:",
        questionTranslation: "តម្រៀបពាក្យទាំងនេះ៖",
        audioText: "Sit on the chair",
        options: ["Sit", "on", "the", "chair"],
        correctAnswer: "Sit on the chair",
        explanation: "'Sit' is the action, and 'chair' is the destination."
      },
      {
        id: "e15",
        type: "writing",
        question: "Listen and type:",
        questionTranslation: "ស្តាប់រួចវាយបញ្ចូល៖",
        audioText: "I open the window",
        correctAnswer: "I open the window",
        explanation: "This describes an action involving a window."
      },
      {
        id: "e16",
        type: "image-match",
        question: "What do you watch on?",
        questionTranslation: "តើអ្នកមើលអ្វីៗតាមរយៈអ្វី?",
        image: "https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20Television%20isolated%20on%20white%20background,%20no%20text?nologo=true",
        options: ["Radio", "Television", "Computer", "Phone"],
        optionTranslations: {
          "Radio": "វិទ្យុ",
          "Television": "ទូរទស្សន៍",
          "Computer": "កុំព្យូទ័រ",
          "Phone": "ទូរស័ព្ទ"
        },
        correctAnswer: "Television",
        explanation: "A Television (TV) is for watching shows and news."
      },
      {
        id: "e17",
        type: "listening",
        question: "Listen and arrange:",
        questionTranslation: "ស្តាប់និងរៀបចំ៖",
        audioText: "Turn off the light",
        options: ["Turn", "off", "the", "light"],
        correctAnswer: "Turn off the light",
        explanation: "It's good to turn off lights when not in use."
      },
      {
        id: "e18",
        type: "speaking",
        question: "Say the object name:",
        questionTranslation: "និយាយឈ្មោះរបស់នេះ៖",
        audioText: "Mirror",
        correctAnswer: "Mirror",
        explanation: "A 'Mirror' shows your reflection."
      }
    ]
  }
];
