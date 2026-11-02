import { Link, useLocation, useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";

const Footer = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    if (location.pathname === "/") {
      if (path === "/" || path === "/#home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        window.history.pushState(null, "", "/");
      } else {
        const id = path.replace("/#", "");
        const element = document.getElementById(id);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
          window.history.pushState(null, "", path);
        }
      }
    } else {
      navigate(path);
    }
  };

  return (
    <footer id="about" className="py-12 px-6 lg:px-12 bg-proctor-dark text-primary-foreground opacity-0 animate-fade-in scroll-mt-20" style={{ animationDelay: '0.2s' }}>
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Logo & Description */}
          <div className="md:col-span-2 opacity-0 animate-slide-in-left" style={{ animationDelay: '0.3s' }}>
            <Link 
              to="/" 
              onClick={(e) => handleNavClick(e, "/")}
              className="flex items-center gap-2 mb-4 transition-transform duration-300 hover:scale-105 group inline-flex"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center transition-all duration-300 group-hover:bg-primary/30">
                <Shield className="w-6 h-6 text-primary-foreground transition-transform duration-300 group-hover:rotate-12" />
              </div>
              <span className="text-xl font-bold">ProctorAI</span>
            </Link>
            <p className="text-primary-foreground/70 leading-relaxed max-w-md">
              Ensuring exam integrity with advanced AI monitoring. Real-time detection of cheating behaviors through webcam, audio, and screen analysis.
            </p>
          </div>

          {/* Quick Links */}
          <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              {[
                { to: "/", label: "Home" },
                { to: "/#features", label: "Features" },
                { to: "/#how-it-works", label: "How It Works" }
              ].map((link) => (
                <li key={link.to}>
                  <a 
                    href={link.to} 
                    onClick={(e) => handleNavClick(e, link.to)}
                    className="text-primary-foreground/70 hover:text-primary-foreground transition-all duration-300 hover:translate-x-2 inline-block cursor-pointer"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Login */}
          <div className="opacity-0 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
            <h4 className="font-semibold mb-4">Login</h4>
            <ul className="space-y-2">
              {[
                { to: "/student-login", label: "Student Login" },
                { to: "/admin-login", label: "Admin Login" }
              ].map((link) => (
                <li key={link.to}>
                  <Link 
                    to={link.to} 
                    className="text-primary-foreground/70 hover:text-primary-foreground transition-all duration-300 hover:translate-x-2 inline-block"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-8 border-t border-primary-foreground/10 text-center opacity-0 animate-fade-in" style={{ animationDelay: '0.6s' }}>
          <p className="text-primary-foreground/60 text-sm">
            © {new Date().getFullYear()} ProctorAI. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;