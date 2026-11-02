import { Link } from "react-router-dom";
import { ArrowRight, Shield, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import MonitoringPreview from "./MonitoringPreview";

const HeroSection = () => {
  const features = [
    "Real-time AI Monitoring",
    "Automated Cheating Detection",
    "Secure & Fair Exams",
  ];

  return (
    <section id="home" className="py-16 lg:py-24 px-6 lg:px-12 bg-background scroll-mt-20">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Content */}
          <div className="opacity-0 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-proctor-blue-light text-proctor-blue px-4 py-2 rounded-full mb-6 opacity-0 animate-scale-in transition-transform duration-300 hover:scale-105" style={{ animationDelay: '0.2s' }}>
              <Shield className="w-4 h-4 animate-pulse" />
              <span className="text-sm font-medium">AI-Powered Exam Proctoring</span>
            </div>

            {/* Heading */}
            <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-proctor-dark leading-tight mb-6 opacity-0 animate-slide-in-left" style={{ animationDelay: '0.3s' }}>
              Secure Online{" "}
              <br />
              Exams with{" "}
              <span className="text-proctor-blue transition-colors duration-300 hover:text-primary">AI{" "}</span>
              <br />
              <span className="text-proctor-blue transition-colors duration-300 hover:text-primary">Proctoring</span>
            </h1>

            {/* Description */}
            <p className="text-lg text-muted-foreground mb-8 max-w-xl leading-relaxed opacity-0 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              Ensure exam integrity with our advanced AI monitoring system. Real-time detection of cheating behaviors through webcam, audio, and screen analysis.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 mb-10 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
              <Link to="/student-login">
                <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-8 py-6 text-base font-semibold inline-flex items-center gap-2 shadow-lg hover:shadow-2xl transition-all duration-500 hover:scale-110 hover:-translate-y-2 active:scale-95 group">
                  Student Login
                  <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-3" />
                </Button>
              </Link>
              <Link to="/admin-login">
                <Button 
                  variant="outline" 
                  className="border-2 border-primary text-primary hover:bg-primary/5 rounded-full px-8 py-6 text-base font-semibold transition-all duration-500 hover:scale-110 hover:-translate-y-2 hover:shadow-xl active:scale-95"
                >
                  Admin Login
                </Button>
              </Link>
            </div>

            {/* Feature List */}
            <div className="flex flex-wrap items-center gap-6">
              {features.map((feature, index) => (
                <div 
                  key={index} 
                  className="flex items-center gap-2 opacity-0 animate-slide-up transition-all duration-300 hover:translate-x-2 group"
                  style={{ animationDelay: `${0.6 + index * 0.15}s` }}
                >
                  <CheckCircle className="w-5 h-5 text-proctor-green transition-transform duration-300 group-hover:scale-125" />
                  <span className="text-sm font-medium text-muted-foreground transition-colors duration-300 group-hover:text-foreground">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Content - Monitoring Preview */}
          <div className="lg:pl-8 opacity-0 animate-slide-in-right" style={{ animationDelay: '0.3s' }}>
            <MonitoringPreview />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;