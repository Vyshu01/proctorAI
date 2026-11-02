import { UserCheck, Camera, FileText, CheckCircle } from "lucide-react";

const HowItWorksSection = () => {
  const steps = [
    {
      icon: UserCheck,
      step: "01",
      title: "Student Login",
      description: "Students log in using their email and password to access available exams.",
    },
    {
      icon: Camera,
      step: "02",
      title: "System Check",
      description: "Grant webcam, microphone, and screen access. Review and accept exam rules.",
    },
    {
      icon: FileText,
      step: "03",
      title: "Take Exam",
      description: "Answer AI-generated questions while being monitored in real-time.",
    },
    {
      icon: CheckCircle,
      step: "04",
      title: "Get Results",
      description: "Receive instant results upon completion. Any violations result in automatic failure.",
    },
  ];

  return (
    <section id="how-it-works" className="py-20 px-6 lg:px-12 bg-background scroll-mt-20">
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-16 opacity-0 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <h2 className="text-3xl lg:text-4xl font-bold text-proctor-dark mb-4">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A simple four-step process to ensure secure and fair online examinations.
          </p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative opacity-0 animate-pop-in" style={{ animationDelay: `${0.2 + index * 0.15}s` }}>
              {/* Connection Line */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-14 left-[60%] w-full h-0.5 bg-border opacity-0 animate-fade-in" style={{ animationDelay: `${0.5 + index * 0.1}s` }}></div>
              )}
              
              <div className="text-center relative z-10 group cursor-pointer">
                {/* Step Number */}
                <div className="inline-block mb-4">
                  <div className="w-28 h-28 rounded-2xl bg-proctor-blue-light flex items-center justify-center relative transition-all duration-500 group-hover:scale-110 group-hover:shadow-xl group-hover:bg-primary/20">
                    <step.icon className="w-12 h-12 text-proctor-blue transition-all duration-300 group-hover:text-primary group-hover:scale-110" />
                    <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center transition-transform duration-300 group-hover:scale-125 group-hover:shadow-lg">
                      {step.step}
                    </span>
                  </div>
                </div>
                
                <h3 className="text-xl font-semibold text-foreground mb-2 transition-colors duration-300 group-hover:text-primary">
                  {step.title}
                </h3>
                <p className="text-muted-foreground leading-relaxed transition-colors duration-300 group-hover:text-foreground/80">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;