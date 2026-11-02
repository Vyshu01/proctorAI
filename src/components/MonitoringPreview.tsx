import { Eye, Mic, Monitor, Shield, CheckCircle } from "lucide-react";

const MonitoringPreview = () => {
  return (
    <div className="relative">
      {/* Status Badge - Top Right */}
      <div className="absolute -top-2 -right-2 z-20 bg-card rounded-xl shadow-lg border border-border px-4 py-3 flex items-center gap-3 opacity-0 animate-pop-in transition-all duration-300 hover:shadow-xl hover:scale-105" style={{ animationDelay: '0.4s' }}>
        <div className="w-10 h-10 rounded-full bg-proctor-green-light flex items-center justify-center">
          <CheckCircle className="w-5 h-5 text-proctor-green animate-scale-in" style={{ animationDelay: '0.6s' }} />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">No Violations</p>
          <p className="text-xs text-muted-foreground">Exam in progress</p>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-card rounded-2xl shadow-xl border border-border overflow-hidden opacity-0 animate-scale-in transition-all duration-500 hover:shadow-2xl" style={{ animationDelay: '0.2s' }}>
        {/* Webcam Feed Area */}
        <div className="relative bg-proctor-card-bg p-8 min-h-[280px] flex flex-col items-center justify-center">
          {/* Monitoring Active Badge */}
          <div className="absolute top-4 right-4 flex items-center gap-2 bg-proctor-green-light px-3 py-1.5 rounded-full opacity-0 animate-fade-in" style={{ animationDelay: '0.5s' }}>
            <span className="w-2 h-2 rounded-full bg-proctor-green animate-pulse"></span>
            <span className="text-xs font-medium text-proctor-green">Monitoring Active</span>
          </div>

          {/* Eye Icon in Center */}
          <div className="w-20 h-20 rounded-full bg-card border-2 border-border flex items-center justify-center mb-4 opacity-0 animate-pop-in transition-transform duration-300 hover:scale-110" style={{ animationDelay: '0.35s' }}>
            <Eye className="w-10 h-10 text-proctor-dark animate-float" />
          </div>
          
          <p className="text-muted-foreground text-sm font-medium opacity-0 animate-fade-in" style={{ animationDelay: '0.45s' }}>Live Webcam Feed</p>
        </div>

        {/* Feature Icons Row */}
        <div className="grid grid-cols-3 divide-x divide-border border-t border-border">
          {[
            { icon: Eye, label: "Eye Tracking" },
            { icon: Mic, label: "Audio" },
            { icon: Monitor, label: "Screen" }
          ].map((item, index) => (
            <div 
              key={index}
              className="flex flex-col items-center py-4 px-3 opacity-0 animate-slide-up transition-all duration-300 hover:bg-muted/50 group cursor-pointer"
              style={{ animationDelay: `${0.5 + index * 0.1}s` }}
            >
              <div className="w-10 h-10 rounded-full bg-proctor-blue-light flex items-center justify-center mb-2 transition-all duration-300 group-hover:scale-125 group-hover:shadow-md group-hover:bg-primary/20">
                <item.icon className="w-5 h-5 text-proctor-blue transition-colors duration-300 group-hover:text-primary" />
              </div>
              <p className="text-xs font-medium text-foreground">{item.label}</p>
              <p className="text-xs font-medium text-proctor-green">Active</p>
            </div>
          ))}
        </div>
      </div>

      {/* AI Protected Badge */}
      <div className="absolute -bottom-4 left-6 bg-card rounded-full shadow-lg border border-border px-4 py-2 flex items-center gap-2 opacity-0 animate-slide-up transition-all duration-300 hover:shadow-xl hover:scale-105" style={{ animationDelay: '0.6s' }}>
        <Shield className="w-4 h-4 text-proctor-blue animate-pulse" />
        <span className="text-sm font-medium text-foreground">AI Protected</span>
      </div>
    </div>
  );
};

export default MonitoringPreview;