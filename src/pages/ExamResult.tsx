import { Link, useLocation } from "react-router-dom";
import { Shield, CheckCircle, XCircle, Trophy, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const ExamResult = () => {
  const location = useLocation();
  const { score, totalQuestions, correctAnswers, studentName, passed } = location.state || {
    score: 0,
    totalQuestions: 0,
    correctAnswers: 0,
    studentName: "Student",
    passed: false,
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 ${
          passed ? "bg-proctor-green-light" : "bg-destructive/10"
        }`}>
          {passed ? (
            <Trophy className="w-10 h-10 sm:w-14 sm:h-14 text-proctor-green" />
          ) : (
            <XCircle className="w-10 h-10 sm:w-14 sm:h-14 text-destructive" />
          )}
        </div>

        {/* Title */}
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          {passed ? "Congratulations!" : "Exam Completed"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mb-6">
          {passed
            ? "You have successfully passed the exam!"
            : "Unfortunately, you did not pass the exam this time."}
        </p>

        {/* Score Card */}
        <div className="bg-card rounded-2xl border border-border p-5 sm:p-6 mb-6 shadow-sm">
          <div className="text-5xl sm:text-6xl font-bold mb-2">
            <span className={passed ? "text-proctor-green" : "text-destructive"}>{score}%</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mb-4">Your Score</p>

          <div className="flex justify-center gap-4 sm:gap-8">
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold text-foreground">{correctAnswers}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground">Correct</p>
            </div>
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold text-foreground">{totalQuestions - correctAnswers}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground">Incorrect</p>
            </div>
            <div className="text-center">
              <p className="text-xl sm:text-2xl font-bold text-foreground">{totalQuestions}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground">Total</p>
            </div>
          </div>
        </div>

        {/* Result Status */}
        <div className={`rounded-2xl border p-3.5 sm:p-4 mb-6 ${
          passed ? "bg-proctor-green-light border-proctor-green/20" : "bg-destructive/10 border-destructive/20"
        }`}>
          <div className="flex items-center justify-center gap-2">
            {passed ? (
              <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-proctor-green" />
            ) : (
              <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-destructive" />
            )}
            <span className={`text-sm sm:text-base font-bold ${passed ? "text-proctor-green" : "text-destructive"}`}>
              {passed ? "PASSED" : "FAILED"}
            </span>
          </div>
        </div>

        {/* Student Name */}
        <p className="text-xs sm:text-sm text-muted-foreground mb-6">
          Student: <span className="font-medium text-foreground">{studentName}</span>
        </p>

        {/* Navigation */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
          <Link to="/student-dashboard" className="w-full sm:w-auto">
            <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-6 py-2.5 sm:py-3 font-semibold inline-flex items-center justify-center gap-2 text-xs sm:text-sm">
              Back to Dashboard
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full rounded-xl px-6 py-2.5 sm:py-3 font-semibold text-xs sm:text-sm">
              Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ExamResult;
