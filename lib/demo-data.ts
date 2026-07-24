import { GeneratedQuiz, QuizSettings } from '@/types/quiz';

export const DEMO_NOTES = `Cell Biology Study Guide

The cell is the basic unit of life. All living organisms are made of cells. There are two main types of cells: prokaryotic cells and eukaryotic cells.

Prokaryotic cells do not have a membrane-bound nucleus. Bacteria are examples of prokaryotic organisms. Their genetic material floats freely in the cytoplasm in a region called the nucleoid.

Eukaryotic cells have a true, membrane-bound nucleus that contains the cell's DNA. Plants, animals, fungi, and protists are eukaryotic organisms.

Cell Organelles:
- Nucleus: The control center of the cell. Contains DNA and directs cell activities. Surrounded by the nuclear envelope, which has pores for transport.
- Mitochondria: The powerhouse of the cell. Produces ATP through cellular respiration. Has its own DNA and double membrane.
- Chloroplasts: Found only in plant cells and some protists. Performs photosynthesis, converting sunlight into glucose. Contains chlorophyll.
- Ribosomes: Sites of protein synthesis. Found in both prokaryotic and eukaryotic cells. Can be free in the cytoplasm or attached to the rough endoplasmic reticulum.
- Endoplasmic Reticulum (ER): A network of membranes. Rough ER has ribosomes and synthesizes proteins. Smooth ER has no ribosomes and is involved in lipid synthesis and detoxification.
- Golgi Apparatus: Modifies, packages, and ships proteins to their destination. Often called the cell's post office.
- Lysosomes: Contain digestive enzymes. Break down waste materials and cellular debris. Found mainly in animal cells.
- Vacuoles: Storage organelles. Plant cells have a large central vacuole for water storage and maintaining turgor pressure.
- Cell membrane: Selectively permeable phospholipid bilayer. Controls what enters and exits the cell.
- Cell wall: Rigid outer layer found in plant cells (made of cellulose), fungi (chitin), and bacteria (peptidoglycan). Provides support and protection.

Cell Division:
Mitosis is the process of cell division that produces two genetically identical daughter cells. It occurs in somatic (body) cells and is used for growth and repair. Mitosis has four main stages: prophase, metaphase, anaphase, and telophase, followed by cytokinesis.

Meiosis produces four genetically unique haploid cells. It occurs in reproductive cells and results in gametes (sperm and eggs). Meiosis involves two rounds of division: Meiosis I and Meiosis II.

Osmosis and Transport:
Osmosis is the diffusion of water across a selectively permeable membrane from an area of high water concentration to an area of low water concentration. In a hypotonic solution, cells gain water and may swell. In a hypertonic solution, cells lose water and shrink. In an isotonic solution, there is no net movement of water.

Active transport requires energy (ATP) to move substances against their concentration gradient. Passive transport (including diffusion and osmosis) does not require energy.`;

export const DEMO_SETTINGS: QuizSettings = {
  questionCount: 10,
  questionFormat: 'mixed',
  difficulty: 'understanding',
  quizMode: 'one_at_a_time',
  feedbackMode: 'after_each',
  sourceMode: 'notes_only',
};

export const DEMO_QUIZ: GeneratedQuiz = {
  quizTitle: 'Cell Biology Practice Quiz',
  sourceSummary:
    'A study guide covering cell types, organelles, cell division processes including mitosis and meiosis, and transport mechanisms including osmosis.',
  questions: [
    {
      id: 'q1',
      type: 'multiple_choice',
      concept: 'Cell Types',
      difficulty: 'understanding',
      question: 'What is the key structural difference between prokaryotic and eukaryotic cells?',
      options: [
        'Eukaryotic cells have a membrane-bound nucleus; prokaryotic cells do not',
        'Prokaryotic cells are larger than eukaryotic cells',
        'Only eukaryotic cells contain ribosomes',
        'Prokaryotic cells have mitochondria; eukaryotic cells do not',
      ],
      correctAnswer: 'Eukaryotic cells have a membrane-bound nucleus; prokaryotic cells do not',
      acceptableAnswers: [],
      explanation:
        'The defining characteristic of eukaryotic cells is their true, membrane-bound nucleus. Prokaryotic cells lack this structure and their genetic material floats freely in the cytoplasm.',
      sourceExcerpt:
        'Prokaryotic cells do not have a membrane-bound nucleus... Eukaryotic cells have a true, membrane-bound nucleus that contains the cell\'s DNA.',
    },
    {
      id: 'q2',
      type: 'multiple_choice',
      concept: 'Mitochondria',
      difficulty: 'understanding',
      question: 'Why are mitochondria often called the "powerhouse of the cell"?',
      options: [
        'They produce ATP through cellular respiration',
        'They control all cell activities through DNA signals',
        'They generate heat to keep the cell warm',
        'They store glucose for later energy use',
      ],
      correctAnswer: 'They produce ATP through cellular respiration',
      acceptableAnswers: [],
      explanation:
        'Mitochondria produce ATP — the cell\'s main energy currency — through the process of cellular respiration, earning them the nickname "powerhouse of the cell."',
      sourceExcerpt:
        'Mitochondria: The powerhouse of the cell. Produces ATP through cellular respiration.',
    },
    {
      id: 'q3',
      type: 'true_false',
      concept: 'Chloroplasts',
      difficulty: 'basic_recall',
      question: 'Chloroplasts are found in both animal cells and plant cells.',
      options: [],
      correctAnswer: 'false',
      acceptableAnswers: [],
      explanation:
        'Chloroplasts are found only in plant cells and some protists. They perform photosynthesis and contain chlorophyll. Animal cells do not have chloroplasts.',
      sourceExcerpt:
        'Chloroplasts: Found only in plant cells and some protists. Performs photosynthesis, converting sunlight into glucose.',
    },
    {
      id: 'q4',
      type: 'fill_blank',
      concept: 'Golgi Apparatus',
      difficulty: 'basic_recall',
      question: 'The Golgi apparatus is sometimes called the cell\'s ________ because it modifies, packages, and ships proteins.',
      options: [],
      correctAnswer: 'post office',
      acceptableAnswers: ['post office', 'Post Office', 'post-office'],
      explanation:
        'Just like a post office processes and routes mail, the Golgi apparatus modifies proteins and directs them to the correct destination inside or outside the cell.',
      sourceExcerpt:
        'Golgi Apparatus: Modifies, packages, and ships proteins to their destination. Often called the cell\'s post office.',
    },
    {
      id: 'q5',
      type: 'multiple_choice',
      concept: 'Mitosis',
      difficulty: 'understanding',
      question: 'What is the primary purpose of mitosis in the human body?',
      options: [
        'Growth and repair of body tissues',
        'Production of sperm and egg cells',
        'Breaking down waste materials',
        'Converting sunlight to energy',
      ],
      correctAnswer: 'Growth and repair of body tissues',
      acceptableAnswers: [],
      explanation:
        'Mitosis produces two genetically identical daughter cells and is used in somatic (body) cells for growth and repair. It is not used for reproductive cell production, which is the role of meiosis.',
      sourceExcerpt:
        'Mitosis is the process of cell division that produces two genetically identical daughter cells. It occurs in somatic (body) cells and is used for growth and repair.',
    },
    {
      id: 'q6',
      type: 'true_false',
      concept: 'Meiosis',
      difficulty: 'understanding',
      question: 'Meiosis produces four genetically unique cells that are haploid.',
      options: [],
      correctAnswer: 'true',
      acceptableAnswers: [],
      explanation:
        'Meiosis undergoes two rounds of division (Meiosis I and II) and results in four haploid cells that are genetically unique due to crossing over and independent assortment.',
      sourceExcerpt:
        'Meiosis produces four genetically unique haploid cells. It occurs in reproductive cells and results in gametes (sperm and eggs).',
    },
    {
      id: 'q7',
      type: 'multiple_choice',
      concept: 'Osmosis',
      difficulty: 'application',
      question: 'A red blood cell is placed in a hypertonic solution. What will most likely happen?',
      options: [
        'The cell will lose water and shrink',
        'The cell will gain water and swell',
        'There will be no net movement of water',
        'The cell will burst due to excess water',
      ],
      correctAnswer: 'The cell will lose water and shrink',
      acceptableAnswers: [],
      explanation:
        'In a hypertonic solution, the concentration of solutes is higher outside the cell than inside. Water moves out of the cell by osmosis to equalize concentrations, causing the cell to shrink.',
      sourceExcerpt:
        'In a hypertonic solution, cells lose water and shrink.',
    },
    {
      id: 'q8',
      type: 'fill_blank',
      concept: 'Cell Membrane',
      difficulty: 'basic_recall',
      question: 'The cell membrane is described as ________ permeable because it controls what enters and exits the cell.',
      options: [],
      correctAnswer: 'selectively',
      acceptableAnswers: ['selectively', 'Selectively', 'semi', 'Semi', 'partially', 'Partially'],
      explanation:
        'The cell membrane is selectively permeable, meaning it allows certain substances to pass through while blocking others. This gives the cell control over its internal environment.',
      sourceExcerpt:
        'Cell membrane: Selectively permeable phospholipid bilayer. Controls what enters and exits the cell.',
    },
    {
      id: 'q9',
      type: 'short_answer',
      concept: 'Active vs Passive Transport',
      difficulty: 'understanding',
      question: 'Explain the difference between active transport and passive transport. What role does energy play in each?',
      options: [],
      correctAnswer: 'Active transport requires ATP/energy to move substances against their concentration gradient. Passive transport (diffusion, osmosis) does not require energy.',
      acceptableAnswers: [],
      explanation:
        'Active transport expends cellular energy (ATP) to move substances from low to high concentration — against the gradient. Passive transport uses the natural concentration gradient and requires no energy input.',
      sourceExcerpt:
        'Active transport requires energy (ATP) to move substances against their concentration gradient. Passive transport (including diffusion and osmosis) does not require energy.',
      answerCriteria: 'Student should explain that active transport requires energy/ATP and moves substances against concentration gradients, while passive transport requires no energy and moves substances with gradients.',
      requiredIdeas: [
        'Active transport requires energy or ATP',
        'Passive transport does not require energy',
        'Active transport moves against the concentration gradient',
        'Passive transport moves with the concentration gradient',
      ],
      modelAnswer:
        'Active transport requires energy in the form of ATP to move substances against their concentration gradient, from an area of low concentration to high concentration. Passive transport, which includes diffusion and osmosis, does not require energy because substances naturally move from areas of high concentration to low concentration (with the gradient).',
    },
    {
      id: 'q10',
      type: 'multiple_choice',
      concept: 'Ribosomes',
      difficulty: 'basic_recall',
      question: 'What is the primary function of ribosomes?',
      options: [
        'Protein synthesis',
        'Energy production',
        'DNA storage',
        'Waste digestion',
      ],
      correctAnswer: 'Protein synthesis',
      acceptableAnswers: [],
      explanation:
        'Ribosomes are the sites where proteins are built (synthesized) in the cell. They can be found free in the cytoplasm or attached to the rough endoplasmic reticulum.',
      sourceExcerpt:
        'Ribosomes: Sites of protein synthesis. Found in both prokaryotic and eukaryotic cells.',
    },
  ],
};
