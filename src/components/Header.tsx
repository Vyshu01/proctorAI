import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Shield, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  const navLinks = [
    { name: "Home", id: "home", path: "/" },
    { name: "Features", id: "features", path: "/#features" },
    { name: "How It Works", id: "how-it-works", path: "/#how-it-works" },
    { name: "About", id: "about", path: "/#about" },
  ];

  // Detect active section on scroll when on home page
  useEffect(() => {
    if (location.pathname !== "/") {
      setActiveSection("");
      return;
    }

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 120;
      const sections = ["about", "how-it-works", "features", "home"];

      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(sectionId);
            return;
          }
        }
      }

      if (window.scrollY < 200) {
        setActiveSection("home");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, [location.pathname]);

  const handleNavClick = (e: React.MouseEvent, link: { name: string; id: string; path: string }) => {
    e.preventDefault();
    setMobileMenuOpen(false);

    if (location.pathname === "/") {
      if (link.id === "home" || link.path === "/") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        window.history.pushState(null, "", "/");
        setActiveSection("home");
      } else {
        const element = document.getElementById(link.id);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
          window.history.pushState(null, "", link.path);
          setActiveSection(link.id);
        }
      }
    } else {
      // Navigate to homepage with hash
      navigate(link.path);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full py-4 px-6 lg:px-12 bg-background/90 backdrop-blur-md border-b border-border transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link 
          to="/" 
          onClick={(e) => handleNavClick(e, { name: "Home", id: "home", path: "/" })}
          className="flex items-center gap-2 transition-transform duration-300 hover:scale-105 group"
        >
          <div className="w-10 h-10 rounded-lg bg-proctor-blue-light flex items-center justify-center transition-all duration-300 group-hover:shadow-lg group-hover:bg-primary/20">
            <Shield className="w-6 h-6 text-proctor-blue transition-transform duration-300 group-hover:rotate-12" />
          </div>
          <span className="text-xl font-bold text-proctor-dark transition-colors duration-300 group-hover:text-primary">ProctorAI</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => {
            const isActive = location.pathname === "/" && (
              activeSection === link.id || 
              (link.id === "home" && !activeSection)
            );

            return (
              <a
                key={link.name}
                href={link.path}
                onClick={(e) => handleNavClick(e, link)}
                className={`text-sm font-medium transition-all duration-300 hover:scale-105 relative after:absolute after:bottom-[-4px] after:left-0 after:w-full after:h-0.5 after:bg-primary after:origin-left after:transition-transform after:duration-300 ${
                  isActive
                    ? "text-primary font-semibold after:scale-x-100"
                    : "text-muted-foreground hover:text-foreground after:scale-x-0 hover:after:scale-x-100"
                }`}
              >
                {link.name}
              </a>
            );
          })}
        </nav>

        {/* Auth Buttons */}
        <div className="hidden md:flex items-center gap-4">
          <Link to="/student-login">
            <Button 
              variant="ghost" 
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-all duration-300 hover:scale-105 hover:bg-muted"
            >
              Student Login
            </Button>
          </Link>
          <Link to="/admin-login">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-6 py-2 text-sm font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg active:scale-95">
              Admin Login
            </Button>
          </Link>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="md:hidden flex items-center">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-foreground hover:bg-muted focus:outline-none transition-colors"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-4 pt-4 border-t border-border flex flex-col gap-4 animate-slide-up bg-background/95 backdrop-blur-lg px-4 py-6 rounded-2xl shadow-xl">
          {navLinks.map((link) => {
            const isActive = location.pathname === "/" && (
              activeSection === link.id || 
              (link.id === "home" && !activeSection)
            );

            return (
              <a
                key={link.name}
                href={link.path}
                onClick={(e) => handleNavClick(e, link)}
                className={`text-base font-medium py-2 px-3 rounded-lg transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {link.name}
              </a>
            );
          })}
          <div className="pt-2 flex flex-col gap-2">
            <Link to="/student-login" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="outline" className="w-full justify-center">
                Student Login
              </Button>
            </Link>
            <Link to="/admin-login" onClick={() => setMobileMenuOpen(false)}>
              <Button className="w-full justify-center bg-primary text-primary-foreground">
                Admin Login
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;