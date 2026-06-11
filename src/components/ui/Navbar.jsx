import React, { useEffect, useState } from "react";
import { CoolThemeToggle } from "../ToggleComponent";
import { motion } from "framer-motion";

const Navbar = ({ toggleTheme }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  // Smooth scroll hide/show logic
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Always show navbar at top
      if (currentScrollY < 80) {
        setIsVisible(true);
      } 
      // Show when scrolling up, hide when scrolling down
      else if (currentScrollY < lastScrollY) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{
        y: isVisible ? 0 : -100,
        opacity: isVisible ? 1 : 0,
      }}
      transition={{
        duration: 0.25,
        ease: [0.25, 1, 0.5, 1],
      }}
      className="fixed top-2 left-0 right-0 z-50 mx-2 rounded-full 
                 dark:bg-surface/30 bg-white/10 backdrop-blur-lg 
                 border dark:border-outline-variant/30  border-gray-200
                 flex justify-between items-center 
                 px-container-margin h-16
                 shadow-sm"
    >
      {/* Logo */}
      <a href="#" className="flex items-center">
        <div className="font-headline-lg font-bold dark:text-primary text-primary-container flex items-center gap-2">
          WTT
        </div>
      </a>

      {/* Theme Toggle */}
      <button className="text-primary" onClick={toggleTheme}>
        <CoolThemeToggle />
      </button>
    </motion.nav>
  );
};

export default Navbar;