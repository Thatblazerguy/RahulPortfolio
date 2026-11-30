import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { Reveal, RevealLines } from "../interactions/Reveal";
import { about } from "../../data/about";
import { scrollToId } from "../../lib/scroll";
import "./about-intro.css";

/**
 * Chapter 02. A short hello between the hero and the work: the portrait, who Rahul is in
 * two lines, three facts, a way to the full /about page, and a nudge to keep scrolling.
 * Drives stage 1 → 1.8 as it scrolls in: the hero installation steps aside here, so
 * it never overlaps the project wheel that follows.
 */
export function AboutIntro() {
  const { intro, portrait } = about;
  return (
    <section id="about" className="ai section" aria-labelledby="about-title" data-stage="1.8" data-stage-span="0.8">
      <div className="ai-scrim" aria-hidden />
      <div className="shell ai-inner">
        <div className="ai-text">
          <p className="label ai-eyebrow">
            <span className="ai-idx chapter-n">02</span> / About
          </p>

          <RevealLines
            as="h2"
            className="h2 ai-title"
            lines={[
              <span key="a" id="about-title">
                {intro.headline.first}
              </span>,
              <span key="b">
                {intro.headline.second}{" "}
                <span className="serif">{intro.headline.accent}</span>
              </span>,
            ]}
          />

          <Reveal delay={0.15} className="ai-copy">
            <p className="lead pretty">{intro.lead}</p>
            <p className="ai-body pretty">{intro.body}</p>
          </Reveal>

          <Reveal delay={0.25} as="ul" className="ai-facts">
            {intro.facts.map((f) => (
              <li key={f.k}>
                <span className="label">{f.k}</span>
                <span className="ai-fact">{f.v}</span>
              </li>
            ))}
          </Reveal>

          <Reveal delay={0.32} className="ai-actions">
            <Link to="/about" className="btn btn-outline" data-cursor="link">
              More about me <ArrowRight className="arrow-r" aria-hidden />
            </Link>
          </Reveal>
        </div>

        {/* revealed upward like a print being uncovered, the photo settling as it lands */}
        <motion.figure
          className="ai-portrait"
          // the white mount arrives with the photo, so a fast scroll past never shows an empty frame
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "0px 0px -12% 0px" }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <motion.div
            className="ai-portrait-clip"
            initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
            viewport={{ once: true, margin: "0px 0px -12% 0px" }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.img
              src={portrait.src}
              alt={portrait.alt}
              width={portrait.width}
              height={portrait.height}
              loading="lazy"
              decoding="async"
              initial={{ scale: 1.08 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true, margin: "0px 0px -12% 0px" }}
              transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
            />
          </motion.div>
        </motion.figure>

        <a
          href="#projects"
          className="ai-hook label"
          onClick={(e) => {
            e.preventDefault();
            scrollToId("projects");
          }}
          data-cursor="link"
        >
          <span className="ai-hook-line" aria-hidden>
            <i />
          </span>
          {intro.hook}
          <ArrowDown className="ai-hook-arrow" aria-hidden />
        </a>
      </div>
    </section>
  );
}
