import { Eye, Mic, Monitor, Brain, AlertTriangle, Shield } from "lucide-react";

const FeaturesSection = () => {
  const features = [
    {
      icon: Eye,
      title: "Eye Movement Tracking",
      description: "Continuously monitors eye direction and head position to detect looking away from screen.",
    },
    {
      icon: Mic,
      title: "Voice Detection",
      description: "Real-time audio monitoring to detect any speech or suspicious background sounds.",
    },
    {
      icon: Monitor,
      title: "Screen Activity Tracking",
      description: "Monitors tab switching, window minimizing, and any attempts to leave the exam page.",
    },
    {
      icon: Brain,
      title: "AI-Generated Questions",
      description: "Dynamic question generation using AI based on subject, difficulty, and exam duration.",
    },
    {
      icon: AlertTriangle,
      title: "Automatic Termination",
      description: "Instant exam termination after 3 warnings with detailed violation logging.",
    },
    {
      icon: Shield,
      title: "Secure & Fair",
      description: "Comprehensive security measures ensure fair examination for all students.",
    },
  ];

  return (
    <section id="features" className="py-20 px-6 lg:px-12 bg-proctor-light-gray scroll-mt-20">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-16 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <h2 className="text-3xl lg:text-4xl font-bold text-proctor-dark mb-4">
            Advanced Proctoring Features
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Our AI-powered system provides comprehensive monitoring to ensure exam integrity.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="bg-card rounded-2xl p-6 border border-border hover:shadow-2xl transition-all duration-500 group hover:-translate-y-3 hover:border-primary/30 opacity-0 animate-pop-in"
              style={{ animationDelay: `${0.2 + index * 0.1}s` }}
            >
              <div className="w-14 h-14 rounded-xl bg-proctor-blue-light flex items-center justify-center mb-4 transition-all duration-500 group-hover:scale-125 group-hover:shadow-lg group-hover:bg-primary/20">
                <feature.icon className="w-7 h-7 text-proctor-blue transition-colors duration-300 group-hover:text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2 transition-colors duration-300 group-hover:text-primary">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed transition-colors duration-300 group-hover:text-foreground/80">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;