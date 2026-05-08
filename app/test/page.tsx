"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

interface TestResult {
  questionIndex: number;
  answer: string;
  correct: boolean;
  timeSpent: number;
  type: "open-ended" | "multiple-choice";
  points: number;
  feedback?: string;
}

export default function TestPage() {
  const [helpContent, setHelpContent] = useState<any>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [showHelp, setShowHelp] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);
  const [helpTimeout, setHelpTimeout] = useState<NodeJS.Timeout | null>(null);
  const [testCompleted, setTestCompleted] = useState(false);
  const [finalFeedback, setFinalFeedback] = useState<string>("");
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [studentName, setStudentName] = useState("Õpilane 1");
  const [saveStatus, setSaveStatus] = useState("");
  const [showMistakes, setShowMistakes] = useState(false);
  const [mistakeTopics, setMistakeTopics] = useState<string[]>([]);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [canProceed, setCanProceed] = useState(false);
  const [showHelpOverlay, setShowHelpOverlay] = useState(false);
  const [wantsHelp, setWantsHelp] = useState(true);
  const [showHelpPrompt, setShowHelpPrompt] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedContent = window.localStorage.getItem("testContent");
    if (savedContent) {
      setHelpContent(JSON.parse(savedContent));
      const nextNumber = Number(window.localStorage.getItem("studentLabelCounter") || "1");
      const newLabel = `Õpilane ${nextNumber}`;
      window.localStorage.setItem("studentLabelCounter", `${nextNumber + 1}`);
      setStudentName(newLabel);
      setAnswers(new Array(JSON.parse(savedContent).test.length).fill(""));
      setQuestionStartTime(Date.now());
    }
  }, []);

  const saveTestResult = async (payload: {
    studentName: string;
    subject: string | null;
    task: string | null;
    testId: string;
    score: number;
    percentage: number;
    correctAnswers: number;
    wrongAnswers: number;
    timeSpent: number;
    date: string;
    topicsMistaken: string[];
    aiFeedback: string;
  }) => {
    try {
      const res = await fetch("/api/results", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setSaveStatus("Tulemus on salvestatud. Admin saab seda hiljem vaadata.");
      } else {
        setSaveStatus("Tulemuse salvestamine ebaõnnestus. Proovi uuesti.");
      }
    } catch (error) {
      console.error("Save error", error);
      setSaveStatus("Tulemuse salvestamisel tekkis viga. Kontrolli internetti või proovi uuesti.");
    }
  };

  const moveToNextQuestion = () => {
    setShowFeedback(false);
    setCanProceed(false);
    setFeedbackMessage("");

    if (currentQuestion < helpContent!.test.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setCurrentAnswer("");
      setQuestionStartTime(Date.now());
      setShowHelp(false);
      setShowHelpOverlay(false);
      if (helpTimeout) clearTimeout(helpTimeout);
    } else {
      // Test completed
      const totalTimeSeconds = Math.floor((Date.now() - questionStartTime) / 1000);
      const totalPoints = testResults.reduce((sum, r) => sum + r.points, 0);
      const maxPoints = helpContent!.test.reduce((sum: number, q: any) => sum + q.points, 0);
      const percentage = Math.round((totalPoints / maxPoints) * 100);
      const correctCount = testResults.filter(r => r.correct).length;
      const incorrectCount = testResults.filter(r => !r.correct).length;

      const reviewTopics = testResults
        .filter(r => !r.correct)
        .map(r => helpContent!.test[r.questionIndex].question)
        .slice(0, 3);

      const weaknesses = testResults
        .filter(r => !r.correct)
        .map(r => helpContent!.test[r.questionIndex].question)
        .slice(0, 3);

      const nextStep = percentage >= 80 ? "Jätka järgmise teemaga." : "Korda läbi vead ja proovi uuesti.";

      const feedback = `Testi tulemus: ${percentage}%

Tugevad küljed:
• ${correctCount} õiget vastust ${helpContent!.test.length} küsimusest.

Arengukohti:
${weaknesses.length > 0 ? weaknesses.map(w => `• ${w}`).join('\n') : '• Kõik vastused olid kindlad.'}

Konkreetne järgmine samm:
${nextStep}
- Korda läbi küsimused, kus jäi segadus.
- Soovituslik kordamisaeg: ${percentage >= 80 ? '10 minutit' : '15-20 minutit'}.
- Tee uuesti samas teemas 2–3 ülesannet.

Motiveeriv toon:
Vead näitavad, kuhu järgmisena keskenduda. Sa õpid targemalt, kui kasutad seda tagasisidet oma järgmise õppesessiooni aluseks.

Testi kokkuvõte:
• Punktid: ${totalPoints}/${maxPoints} (${percentage}%)
• Aeg: ${Math.floor(totalTimeSeconds / 60)} min ${totalTimeSeconds % 60} s
• Õigeid vastuseid: ${correctCount}
• Vigu: ${incorrectCount}

${percentage < 60 ? 'Soovitus: alusta uuesti konspekti lugemist ja keskendu enim segadust tekitanud teemadele.' : 'Soovitus: kui tunned ennast kindlalt, liigu järgmise teema juurde.'}`.trim();

      setFinalFeedback(feedback);
      setMistakeTopics(reviewTopics);

      const subject = new URLSearchParams(window.location.search).get("subject");
      const task = new URLSearchParams(window.location.search).get("task");

      saveTestResult({
        studentName: studentName.trim() || 'Tundmatu õpilane',
        subject,
        task,
        testId: `${subject || 'Teema'} - ${task || 'Test'}`,
        score: totalPoints,
        percentage,
        correctAnswers: correctCount,
        wrongAnswers: incorrectCount,
        timeSpent: totalTimeSeconds,
        date: new Date().toISOString(),
        topicsMistaken: reviewTopics,
        aiFeedback: feedback
      });

      setTestCompleted(true);
    }
  };

  const submitAnswer = () => {
    const question = helpContent!.test[currentQuestion];
    const timeSpent = Math.floor((Date.now() - questionStartTime) / 1000);
    let isCorrect = false;
    let feedback = "";
    let points = 0;

    if (question.type === "multiple-choice") {
      isCorrect = currentAnswer === question.correct;
      feedback = isCorrect ? "Õige! 🎉" : `Vale. Õige vastus on ${question.correct}. ${question.explanation}`;
      points = isCorrect ? question.points : 0;
    } else {
      // Open-ended - simple check
      const userAnswer = currentAnswer.toLowerCase().trim();
      const sampleAnswer = question.sampleAnswer?.toLowerCase().trim() || "";
      isCorrect = userAnswer.includes(sampleAnswer.split(' ')[0]) || sampleAnswer.includes(userAnswer.split(' ')[0]);
      feedback = isCorrect ? "Hea vastus! 👍" : `Mõtle veel: ${question.sampleAnswer}`;
      points = isCorrect ? question.points : Math.floor(question.points / 2);
    }

    const result: TestResult = {
      questionIndex: currentQuestion,
      answer: currentAnswer,
      correct: isCorrect,
      timeSpent,
      type: question.type,
      points,
      feedback
    };

    setTestResults([...testResults, result]);
    setFeedbackMessage(feedback);
    setShowFeedback(true);
    setCanProceed(true);
  };

  if (!helpContent) {
    return <div style={{ padding: 20, textAlign: "center" }}>Laen testi...</div>;
  }

  if (testCompleted) {
    return (
      <div style={{ padding: 20, backgroundColor: "#F0F8F0", minHeight: "100vh" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", backgroundColor: "white", padding: 30, borderRadius: 12, boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}>
          <h1 style={{ textAlign: "center", color: "#000" }}>Test lõpetatud! 🎉</h1>
          <div style={{ whiteSpace: "pre-line", marginBottom: 30, padding: 20, backgroundColor: "#E8F8F5", borderRadius: 12, border: "1px solid #40E0D0", color: "#004D40" }}>
            {finalFeedback}
          </div>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <button
              onClick={() => setShowMistakes(!showMistakes)}
              style={{
                background: "linear-gradient(135deg, #FF9800 0%, #F57C00 100%)",
                color: "white",
                padding: "15px 30px",
                border: "none",
                borderRadius: 12,
                cursor: "pointer",
                marginRight: 15,
                fontSize: 16,
                fontWeight: "bold",
                boxShadow: "0 4px 12px rgba(255,152,0,0.3)"
              }}
            >
              📝 Vaata minu vigu
            </button>
            <Link href="/">
              <button
                style={{
                  background: "linear-gradient(135deg, #6C757D 0%, #495057 100%)",
                  color: "white",
                  padding: "15px 30px",
                  border: "none",
                  borderRadius: 12,
                  cursor: "pointer",
                  fontSize: 16,
                  fontWeight: "bold",
                  boxShadow: "0 4px 12px rgba(108,117,125,0.3)"
                }}
              >
                🚀 Mine järgmise teema juurde
              </button>
            </Link>
          </div>
          {saveStatus && (
            <div style={{ marginTop: 20, padding: 20, borderRadius: 12, backgroundColor: "#E8F8F5", border: "1px solid #40E0D0", color: "#004D40" }}>
              {saveStatus}
            </div>
          )}
          {showMistakes && mistakeTopics.length > 0 && (
            <div style={{ marginTop: 25, padding: 20, borderRadius: 12, backgroundColor: "#FFF8E1", border: "1px solid #FFC107", color: "#5D4037" }}>
              <h3 style={{ marginTop: 0, color: "#5D4037" }}>🧠 Küsimused, mida vaadata uuesti</h3>
              <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
                {mistakeTopics.map((topic, index) => (
                  <li key={index}>{topic}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 20, backgroundColor: "#F0F8F0", minHeight: "100vh" }}>
      <div style={{ maxWidth: 800, margin: "0 auto", backgroundColor: "white", padding: 30, borderRadius: 12, boxShadow: "0 4px 20px rgba(0,0,0,0.1)" }}>
        <h2 style={{ fontSize: 26, color: "#000", marginBottom: 20, textAlign: "center" }}>🧠 Test ({helpContent.test.length} küsimust)</h2>

        <div style={{
          padding: 25,
          backgroundColor: "#E0F2F1",
          borderRadius: 12,
          border: "2px solid #008B8B",
          marginBottom: 20
        }}>
          <h3 style={{ marginTop: 0, color: "#000" }}>Küsimus {currentQuestion + 1} / {helpContent.test.length}</h3>
          <p style={{ fontSize: 18, color: "#000", marginBottom: 20 }}>{helpContent.test[currentQuestion].question}</p>

          {helpContent.test[currentQuestion].type === "multiple-choice" && helpContent.test[currentQuestion].options && (
            <div style={{ marginBottom: 20 }}>
              {helpContent.test[currentQuestion].options.map((option: string, index: number) => (
                <label key={index} style={{ display: "block", marginBottom: 10, color: "#000" }}>
                  <input
                    type="radio"
                    name="answer"
                    value={option.charAt(0)}
                    checked={currentAnswer === option.charAt(0)}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    style={{ marginRight: 10 }}
                  />
                  {option}
                </label>
              ))}
            </div>
          )}

          {helpContent.test[currentQuestion].type === "open-ended" && (
            <textarea
              value={currentAnswer}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              placeholder="Sinu vastus..."
              style={{
                width: "100%",
                minHeight: 100,
                padding: 15,
                borderRadius: 8,
                border: "2px solid #40E0D0",
                fontSize: 16,
                lineHeight: 1.5,
                backgroundColor: "white",
                color: "#000",
                resize: "vertical"
              }}
            />
          )}

          <div style={{ textAlign: "center", marginTop: 20 }}>
            <button
              onClick={submitAnswer}
              disabled={!currentAnswer.trim()}
              style={{
                background: "linear-gradient(135deg, #28A745 0%, #20C997 100%)",
                color: "white",
                padding: "12px 25px",
                border: "none",
                borderRadius: 10,
                cursor: currentAnswer.trim() ? "pointer" : "not-allowed",
                fontSize: 16,
                fontWeight: "bold",
                boxShadow: "0 4px 12px rgba(40,167,69,0.3)"
              }}
            >
              Esita vastus
            </button>
          </div>
        </div>

        {showFeedback && (
          <div style={{ marginBottom: 20, padding: 20, borderRadius: 12, backgroundColor: feedbackMessage.includes("Õige") ? "#E8F8F5" : "#FFF8E1", border: `1px solid ${feedbackMessage.includes("Õige") ? "#40E0D0" : "#FFC107"}`, color: feedbackMessage.includes("Õige") ? "#004D40" : "#5D4037" }}>
            <p style={{ margin: 0, fontSize: 16 }}>{feedbackMessage}</p>
          </div>
        )}

        {canProceed && (
          <div style={{ textAlign: "center" }}>
            <button
              onClick={moveToNextQuestion}
              style={{
                background: "linear-gradient(135deg, #007BFF 0%, #0056B3 100%)",
                color: "white",
                padding: "15px 30px",
                border: "none",
                borderRadius: 12,
                cursor: "pointer",
                fontSize: 16,
                fontWeight: "bold",
                boxShadow: "0 4px 12px rgba(0,123,255,0.3)"
              }}
            >
              {currentQuestion < helpContent.test.length - 1 ? "Järgmine küsimus" : "Lõpeta test"}
            </button>
          </div>
        )}

        {showHelpOverlay && (
          <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
            <div style={{ backgroundColor: "white", padding: 30, borderRadius: 12, maxWidth: 500, textAlign: "center" }}>
              <h3 style={{ color: "#000" }}>💡 Abi</h3>
              <p style={{ color: "#000", marginBottom: 20 }}>{helpContent.test[currentQuestion].sampleAnswer || helpContent.test[currentQuestion].explanation || "Vaata konspekti ja mõtle põhipunktidele."}</p>
              <button
                onClick={() => setShowHelpOverlay(false)}
                style={{
                  background: "#6C757D",
                  color: "white",
                  padding: "10px 20px",
                  border: "none",
                  borderRadius: 8,
                  cursor: "pointer"
                }}
              >
                Sulge
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}