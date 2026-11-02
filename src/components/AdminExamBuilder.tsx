// FEATURE 3: Super Admin exam & MCQ builder (create subject, set duration/pool, add 4-option questions)

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Pencil, Trash2, BookOpen, ArrowLeft, CheckCircle, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, AdminExamItem, AdminQuestionItem } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const EMPTY_EXAM = {
  title: "",
  subject: "",
  category: "programming",
  description: "",
  durationMinutes: 45,
  totalQuestions: 10,
  isActive: true,
};

const EMPTY_QUESTION = {
  question: "",
  options: ["", "", "", ""],
  correctAnswer: 0,
  topic: "",
};

const AdminExamBuilder = () => {
  const { toast } = useToast();
  const [exams, setExams] = useState<AdminExamItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingExam, setSavingExam] = useState(false);
  const [examForm, setExamForm] = useState({ ...EMPTY_EXAM });
  const [editingExamId, setEditingExamId] = useState<string | null>(null);

  const [selectedExam, setSelectedExam] = useState<AdminExamItem | null>(null);
  const [questions, setQuestions] = useState<AdminQuestionItem[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [questionForm, setQuestionForm] = useState({ ...EMPTY_QUESTION });
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [bulkJson, setBulkJson] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [uploadingBulk, setUploadingBulk] = useState(false);

  const loadExams = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.admin.getExams();
      setExams(data.exams);
    } catch (err: any) {
      toast({ title: "Could not load exams", description: err.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const openQuestions = async (exam: AdminExamItem) => {
    setSelectedExam(exam);
    setLoadingQuestions(true);
    setEditingQuestionId(null);
    setQuestionForm({ ...EMPTY_QUESTION });
    try {
      const data = await api.admin.getExamQuestions(exam.id);
      setQuestions(data.questions);
    } catch (err: any) {
      toast({ title: "Could not load questions", description: err.message, variant: "destructive" });
    } finally {
      setLoadingQuestions(false);
    }
  };

  const submitExam = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!examForm.title.trim() || !examForm.subject.trim()) {
      toast({ title: "Missing fields", description: "Title and subject are required.", variant: "destructive" });
      return;
    }
    setSavingExam(true);
    try {
      if (editingExamId) {
        await api.admin.updateExam(editingExamId, examForm);
        toast({ title: "Exam updated" });
      } else {
        await api.admin.createExam(examForm);
        toast({ title: "Exam created", description: "Open it to add MCQs to the pool." });
      }
      setExamForm({ ...EMPTY_EXAM });
      setEditingExamId(null);
      await loadExams();
    } catch (err: any) {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    } finally {
      setSavingExam(false);
    }
  };

  const removeExam = async (exam: AdminExamItem) => {
    if (!confirm("Delete this exam, its questions, and every student attempt? This cannot be undone.")) {
      return;
    }
    try {
      const result = await api.admin.deleteExam(exam.id);
      toast({ title: result.message });
      if (selectedExam?.id === exam.id) setSelectedExam(null);
      await loadExams();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    }
  };

  const submitQuestion = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedExam) return;
    const options = questionForm.options.map((o) => o.trim());
    if (!questionForm.question.trim() || options.some((o) => !o)) {
      toast({ title: "Invalid question", description: "Enter the question and all 4 options.", variant: "destructive" });
      return;
    }
    setSavingQuestion(true);
    try {
      const payload = {
        question: questionForm.question.trim(),
        options,
        correctAnswer: questionForm.correctAnswer,
        topic: questionForm.topic.trim() || selectedExam.subject,
      };
      if (editingQuestionId) {
        await api.admin.updateQuestion(editingQuestionId, payload);
        toast({ title: "Question updated" });
      } else {
        await api.admin.addQuestion(selectedExam.id, payload);
        toast({ title: "Question added to pool" });
      }
      setQuestionForm({ ...EMPTY_QUESTION });
      setEditingQuestionId(null);
      await openQuestions(selectedExam);
      await loadExams();
    } catch (err: any) {
      toast({ title: "Question save failed", description: err.message, variant: "destructive" });
    } finally {
      setSavingQuestion(false);
    }
  };

  const SAMPLE_BULK_JSON = `[
  {
    "question": "What does SQL stand for?",
    "options": ["Structured Query Language", "Simple Query List", "Server Queue Logic", "None of these"],
    "correctAnswer": 0,
    "topic": "DBMS"
  },
  {
    "question": "Which HTTP status code means Not Found?",
    "options": ["200", "301", "404", "500"],
    "correctAnswer": 2,
    "topic": "Networking"
  }
]`;

  const parseBulkJson = (raw: string) => {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.questions)) return parsed.questions;
    throw new Error('JSON must be an array, or { "questions": [ ... ] }');
  };

  const submitBulkQuestions = async () => {
    if (!selectedExam) return;
    let questionsPayload: Array<{ question: string; options: string[]; correctAnswer: number; topic?: string }>;
    try {
      questionsPayload = parseBulkJson(bulkJson);
    } catch (err: any) {
      toast({ title: "Invalid JSON", description: err.message || "Could not parse the file.", variant: "destructive" });
      return;
    }
    if (questionsPayload.length === 0) {
      toast({ title: "Empty file", description: "Add at least one question object.", variant: "destructive" });
      return;
    }
    setUploadingBulk(true);
    try {
      const result = await api.admin.bulkAddQuestions(selectedExam.id, {
        questions: questionsPayload,
        replaceExisting,
      });
      toast({ title: "Bulk upload complete", description: result.message });
      setBulkJson("");
      setReplaceExisting(false);
      await openQuestions(selectedExam);
      await loadExams();
    } catch (err: any) {
      toast({ title: "Bulk upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingBulk(false);
    }
  };

  const onBulkFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBulkJson(text);
    event.target.value = "";
    toast({ title: "File loaded", description: `${file.name} — review the JSON, then click Import.` });
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_BULK_JSON], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-questions.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const removeQuestion = async (id: string) => {
    if (!selectedExam || !confirm("Delete this question?")) return;
    try {
      await api.admin.deleteQuestion(id);
      await openQuestions(selectedExam);
      await loadExams();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 gap-2 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading exams...
      </div>
    );
  }

  if (selectedExam) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedExam(null)}>
            <ArrowLeft className="w-4 h-4 mr-1" /> All exams
          </Button>
          <p className="text-xs text-muted-foreground">
            Pool: {questions.length} • Shown per test: {selectedExam.totalQuestions}
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold">{selectedExam.title}</h2>
          <p className="text-sm text-muted-foreground">{selectedExam.subject} · {selectedExam.durationMinutes} min</p>
        </div>

        <form onSubmit={submitQuestion} className="bg-card border border-border rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold">{editingQuestionId ? "Edit question" : "Add MCQ (4 options)"}</h3>
          <Input
            placeholder="Question text"
            value={questionForm.question}
            onChange={(e) => setQuestionForm((p) => ({ ...p, question: e.target.value }))}
          />
          <Input
            placeholder="Topic (optional)"
            value={questionForm.topic}
            onChange={(e) => setQuestionForm((p) => ({ ...p, topic: e.target.value }))}
          />
          {questionForm.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuestionForm((p) => ({ ...p, correctAnswer: i }))}
                className={`shrink-0 w-8 h-8 rounded-lg text-xs font-bold border ${
                  questionForm.correctAnswer === i ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border"
                }`}
                title="Mark as correct"
              >
                {String.fromCharCode(65 + i)}
              </button>
              <Input
                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                value={opt}
                onChange={(e) =>
                  setQuestionForm((p) => {
                    const options = [...p.options];
                    options[i] = e.target.value;
                    return { ...p, options };
                  })
                }
              />
            </div>
          ))}
          <p className="text-[11px] text-muted-foreground">Highlighted letter is the correct answer.</p>
          <div className="flex gap-2">
            <Button type="submit" disabled={savingQuestion}>
              {savingQuestion ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span className="ml-1.5">{editingQuestionId ? "Update question" : "Add question"}</span>
            </Button>
            {editingQuestionId && (
              <Button type="button" variant="ghost" onClick={() => { setEditingQuestionId(null); setQuestionForm({ ...EMPTY_QUESTION }); }}>
                Cancel
              </Button>
            )}
          </div>
        </form>

        {/* FEATURE 3: import a full 150-question pool as JSON */}
        <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Bulk upload JSON (up to 300 questions)
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Each item needs <code>question</code>, 4 <code>options</code>, and <code>correctAnswer</code> 0–3 (A=0). You can paste JSON or choose a .json file.
          </p>
          <Textarea
            rows={8}
            placeholder='[ { "question": "...", "options": ["A","B","C","D"], "correctAnswer": 0, "topic": "SQL" } ]'
            value={bulkJson}
            onChange={(e) => setBulkJson(e.target.value)}
            className="font-mono text-xs"
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
            />
            Replace existing questions in this exam (otherwise new ones are appended)
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={submitBulkQuestions} disabled={uploadingBulk || !bulkJson.trim()}>
              {uploadingBulk ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span className="ml-1.5">Import JSON</span>
            </Button>
            <Button type="button" variant="outline" asChild>
              <label className="cursor-pointer">
                Choose .json file
                <input type="file" accept="application/json,.json" className="hidden" onChange={onBulkFile} />
              </label>
            </Button>
            <Button type="button" variant="ghost" onClick={downloadSample}>
              Download sample
            </Button>
          </div>
        </div>

        {loadingQuestions ? (
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        ) : questions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No questions yet. Students cannot start this exam until the pool has items.</p>
        ) : (
          <div className="space-y-3">
            {questions.map((q, index) => (
              <div key={q.id} className="bg-card border border-border rounded-xl p-4">
                <div className="flex justify-between gap-3">
                  <p className="text-sm font-medium">
                    {index + 1}. {q.question}
                  </p>
                  <div className="flex gap-1 shrink-0">
                    <Button size="sm" variant="ghost" onClick={() => {
                      setEditingQuestionId(q.id);
                      setQuestionForm({
                        question: q.question,
                        options: [...q.options, "", "", "", ""].slice(0, 4),
                        correctAnswer: q.correctAnswer,
                        topic: q.topic || "",
                      });
                    }}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => removeQuestion(q.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
                <ul className="mt-2 space-y-1">
                  {q.options.map((opt, i) => (
                    <li key={i} className={`text-xs flex items-center gap-1.5 ${i === q.correctAnswer ? "text-proctor-green font-semibold" : "text-muted-foreground"}`}>
                      {i === q.correctAnswer && <CheckCircle className="w-3 h-3" />}
                      {String.fromCharCode(65 + i)}. {opt}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submitExam} className="bg-card border border-border rounded-2xl p-4 sm:p-6 space-y-3">
        <h2 className="text-lg font-semibold">{editingExamId ? "Edit exam" : "Create exam / subject"}</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label>Title</Label>
            <Input value={examForm.title} onChange={(e) => setExamForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Midterm — Databases" />
          </div>
          <div>
            <Label>Subject</Label>
            <Input value={examForm.subject} onChange={(e) => setExamForm((p) => ({ ...p, subject: e.target.value }))} placeholder="e.g. DBMS" />
          </div>
          <div>
            <Label>Category</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={examForm.category}
              onChange={(e) => setExamForm((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="programming">Programming</option>
              <option value="networking">Networking</option>
              <option value="os">Operating Systems</option>
              <option value="other_cs">Other CS</option>
              <option value="custom">Custom (from subject name)</option>
            </select>
          </div>
          <div>
            <Label>Duration (minutes)</Label>
            <Input type="number" min={5} max={240} value={examForm.durationMinutes} onChange={(e) => setExamForm((p) => ({ ...p, durationMinutes: Number(e.target.value) }))} />
          </div>
          <div>
            <Label>Questions shown per test</Label>
            <Input type="number" min={1} max={50} value={examForm.totalQuestions} onChange={(e) => setExamForm((p) => ({ ...p, totalQuestions: Number(e.target.value) }))} />
          </div>
        </div>
        <div>
          <Label>Description</Label>
          <Textarea value={examForm.description} onChange={(e) => setExamForm((p) => ({ ...p, description: e.target.value }))} rows={2} />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={savingExam}>
            {savingExam ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span className="ml-1.5">{editingExamId ? "Update exam" : "Create exam"}</span>
          </Button>
          {editingExamId && (
            <Button type="button" variant="ghost" onClick={() => { setEditingExamId(null); setExamForm({ ...EMPTY_EXAM }); }}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {exams.length === 0 ? (
          <p className="text-sm text-muted-foreground">No exams yet.</p>
        ) : (
          exams.map((exam) => (
            <div key={exam.id} className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-sm">{exam.title}</h3>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${exam.isActive ? "bg-proctor-green-light text-proctor-green" : "bg-muted text-muted-foreground"}`}>
                    {exam.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {exam.subject} · {exam.durationMinutes} min · {exam.totalQuestions} shown / {exam.poolSize} in pool · {exam.attemptCount} attempts
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => openQuestions(exam)}>Manage questions</Button>
                <Button size="sm" variant="outline" onClick={() => {
                  setEditingExamId(exam.id);
                  setExamForm({
                    title: exam.title,
                    subject: exam.subject,
                    category: exam.category,
                    description: exam.description || "",
                    durationMinutes: exam.durationMinutes,
                    totalQuestions: exam.totalQuestions,
                    isActive: exam.isActive,
                  });
                }}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeExam(exam)}>
                  <Trash2 className="w-3.5 h-3.5 text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminExamBuilder;
